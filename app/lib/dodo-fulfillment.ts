import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { renderQueue } from "./queue";

interface FulfillDodoPaymentInput {
  paymentId: string;
  userId: string;
  projectId?: string;
  credits: number;
}

export type FulfillDodoPaymentResult = "credited" | "duplicate" | "user-not-found";

// Shared by the webhook handler (app/lib/auth.ts) and the manual reconciliation
// endpoint (app/api/admin/dodo-reconcile) so both stay in lockstep.
export async function fulfillDodoPayment({
  paymentId,
  userId,
  projectId,
  credits,
}: FulfillDodoPaymentInput): Promise<FulfillDodoPaymentResult> {
  try {
    // Idempotency record + credit increment must land together — if the
    // increment failed after the idempotency row committed, the payment
    // would be marked "processed" forever with no credits ever applied.
    await prisma.$transaction([
      prisma.dodoEvent.create({ data: { id: paymentId } }),
      prisma.user.update({
        where: { id: userId },
        data: { renderCredits: { increment: credits } },
      }),
    ]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      console.log("[dodo-fulfillment] Duplicate payment, skipping:", paymentId);
      return "duplicate";
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      console.error("[dodo-fulfillment] User not found, skipping:", userId, paymentId);
      return "user-not-found";
    }
    throw err;
  }

  console.log(`[dodo-fulfillment] +${credits} credits → user ${userId} (payment ${paymentId})`);

  if (projectId) {
    const project = await prisma.project.findUnique({
      where: { projectId, userId },
      select: { status: true },
    });

    if (project?.status === "DRAFT") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { renderCredits: { decrement: 1 } },
        }),
        prisma.project.update({
          where: { projectId },
          data: { status: "QUEUED" },
        }),
      ]);
      await renderQueue.add("render", { projectId, userId }, { jobId: projectId });
      console.log(`[dodo-fulfillment] Queued render for project ${projectId}`);
    }
  }

  return "credited";
}
