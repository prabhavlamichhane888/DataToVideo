# Architecture

## What Was Replaced (do not restore)

Old codebase was AI short-video generator. These are gone:
- `app/actions/script.ts` — GPT-4o scripts
- `app/actions/image.ts` — Replicate images
- `app/actions/audio.ts` — ElevenLabs TTS
- `app/actions/captions.ts` — AssemblyAI

## What Stays

BullMQ queue (`app/lib/queue.ts`) · Worker (`worker/worker.ts`) · Remotion Lambda (`app/actions/render.ts`) · S3 uploads · Stripe checkout + webhook

## Auth: Better Auth

Package: `better-auth` with Prisma adapter.

```
app/lib/auth.ts          — server config (betterAuth({ ... }))
app/lib/auth-client.ts   — client hooks (createAuthClient())
app/api/auth/[...all]/route.ts  — auth API handler
```

Protect routes via `auth.api.getSession()` in server components.
No middleware.ts Clerk guard — use Better Auth session checks per route/layout.

## New `processes.ts` Pipeline

```
processes(projectId)
  1. Load project (sheetData, templateId, title, theme, aspectRatio)
  2. Validate sheetData against template schema
  3. status = RENDERING
  4. renderVideo(projectId)   ← passes template props to Remotion Lambda
  5. status = COMPLETED, set videoUrl
  catch: status = FAILED
```

## Remotion Template Structure

```
app/remotion/
  Root.tsx                     — registers all 5 compositions (id = template slug)
  templates/
    Ranking.tsx
    Leaderboard.tsx
    Comparison.tsx
    BarChartRace.tsx
    Timeline.tsx
  shared/
    ThemeProvider.tsx           — theme slug → color palette
    AspectRatioWrapper.tsx
```

Aspect ratios: `16:9` = 1920×1080, `9:16` = 1080×1920.
Animation behavior is **fixed per template** — no user control over animations.

## DB Schema (Prisma)

```prisma
model User {
  userId    String    @id
  name      String?
  email     String    @unique
  createdAt DateTime  @default(now())
  projects  Project[]
}

model Project {
  projectId   String        @id @default(cuid())
  createdAt   DateTime      @default(now())
  templateId  String
  title       String
  theme       String        @default("default")
  aspectRatio String        @default("16:9")
  sheetData   Json?
  status      ProjectStatus @default(DRAFT)
  videoUrl    String?
  userId      String
  user        User          @relation(fields: [userId], references: [userId])
}

enum ProjectStatus {
  DRAFT
  AWAITING_PAYMENT
  QUEUED
  RENDERING
  COMPLETED
  FAILED
}
```

No `credits` field. No `Video` model. No `prompt`/`content`/`imagePrompts`/`captions`.

## Env Vars

Keep: `DATABASE_URL`, `DIRECT_URL`, `AWS_*`, `S3_BUCKET_NAME`, `REMOTION_AWS_*`, `STRIPE_*`, `UPSTASH_REDIS_URL`
Add: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
Remove: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `OPENAI_API_KEY`, `REPLICATE_API_TOKEN`, `ELEVENLABS_API_KEY`, `ASSEMBLYAI_API_KEY`
