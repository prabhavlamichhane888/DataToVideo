import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink, twoFactor, admin } from "better-auth/plugins";
import { dodopayments, checkout, portal, webhooks } from "@dodopayments/better-auth";
import DodoPayments from "dodopayments";
import { Resend } from "resend";
import { prisma } from "./db";
import { redisConnection } from "./queue";
import { fulfillDodoPayment } from "./dodo-fulfillment";
import {
  verificationEmailHtml,
  resetPasswordEmailHtml,
  magicLinkEmailHtml,
  changeEmailHtml,
} from "./email";

if (!process.env.BETTER_AUTH_SECRET) {
	throw new Error("BETTER_AUTH_SECRET env var is required");
}
if (!process.env.DODO_PAYMENTS_API_KEY) {
	throw new Error("DODO_PAYMENTS_API_KEY env var is required");
}
if (!process.env.DODO_PAYMENTS_WEBHOOK_SECRET) {
	throw new Error("DODO_PAYMENTS_WEBHOOK_SECRET env var is required");
}
if (!process.env.DODO_RENDER_PACK_PRODUCT_ID) {
	throw new Error("DODO_RENDER_PACK_PRODUCT_ID env var is required");
}

const isProd = process.env.NODE_ENV === "production";
const sendEmails = isProd || process.env.SEND_EMAILS === "true";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM ?? "DataToVideo <onboarding@resend.dev>";

const CREDITS_PER_PACK = 10;

// Independent of NODE_ENV: a deployed environment (like UAT) still runs
// NODE_ENV=production for build/runtime behavior, but may not have a Dodo
// Live Mode business account yet — DODO_TEST_MODE lets it use a Test Mode
// key against a real prod-shaped deploy.
const dodoLiveMode = isProd && process.env.DODO_TEST_MODE !== "true";

const dodoClient = new DodoPayments({
	bearerToken: process.env.DODO_PAYMENTS_API_KEY!,
	environment: dodoLiveMode ? "live_mode" : "test_mode",
});

export const auth = betterAuth({
	database: prismaAdapter(prisma, { provider: "postgresql" }),

	secret: process.env.BETTER_AUTH_SECRET!,
	baseURL: process.env.BETTER_AUTH_URL!,

	trustedOrigins: [
		process.env.BETTER_AUTH_URL!,
		...(isProd ? [] : ["http://localhost:3000"]),
		// Set to your current ngrok forwarding URL when testing the Dodo
		// webhook locally and browsing the app through the tunnel.
		...(process.env.NGROK_URL ? [process.env.NGROK_URL] : []),
	].filter(Boolean),

	secondaryStorage: {
		get: async (key: string) => {
			return redisConnection.get(`ba:${key}`);
		},
		set: async (key: string, value: string, ttl?: number) => {
			if (ttl) {
				await redisConnection.set(`ba:${key}`, value, "EX", ttl);
			} else {
				await redisConnection.set(`ba:${key}`, value);
			}
		},
		delete: async (key: string) => {
			await redisConnection.del(`ba:${key}`);
		},
	},

	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8,
		maxPasswordLength: 128,
		autoSignIn: false,
		requireEmailVerification: true,
		sendResetPassword: async ({ user, url }) => {
			if (!sendEmails) {
				console.log(`[reset-password] to=${user.email} url=${url}`);
				return;
			}
			await resend.emails.send({
				from: FROM,
				to: user.email,
				subject: "Reset your DataToVideo password",
				html: resetPasswordEmailHtml(url),
			});
		},
		resetPasswordTokenExpiresIn: 60 * 60,
	},

	emailVerification: {
		sendVerificationEmail: async ({ user, url }) => {
			if (!sendEmails) {
				console.log(`[verify-email] to=${user.email} url=${url}`);
				return;
			}
			await resend.emails.send({
				from: FROM,
				to: user.email,
				subject: "Verify your DataToVideo email",
				html: verificationEmailHtml(url),
			});
		},
		sendOnSignUp: true,
		autoSignInAfterVerification: false,
		expiresIn: 60 * 60,
	},

	user: {
		changeEmail: {
			enabled: true,
			sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
				if (!sendEmails) {
					console.log(
						`[change-email] to=${user.email} newEmail=${newEmail} url=${url}`,
					);
					return;
				}
				await resend.emails.send({
					from: FROM,
					to: newEmail,
					subject: "Confirm your new DataToVideo email",
					html: changeEmailHtml(user.email, newEmail, url),
				});
			},
		},
		deleteUser: {
			enabled: true,
		},
	},

	socialProviders: {
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID!,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
		},
		// github: {
		//   clientId: process.env.GITHUB_CLIENT_ID!,
		//   clientSecret: process.env.GITHUB_CLIENT_SECRET!,
		// },
	},

	account: {
		accountLinking: {
			enabled: true,
			// Google verifies the email itself before issuing a token, so trust that as
			// proof of ownership rather than requiring our own separate verification —
			// without this, a user who signed up with email/password and never clicked
			// the verification link gets "account_not_linked" when they try Google with
			// the same email, even though Google already vouches for it.
			// `requireLocalEmailVerified` isn't provider-scoped in better-auth (see
			// oauth2/link-account.ts) — it's safe here only because Google is currently
			// the sole social provider. Revisit if another one is added.
			trustedProviders: ["google"],
			requireLocalEmailVerified: false,
		},
	},

	session: {
		expiresIn: 60 * 60 * 24 * 7,
		updateAge: 60 * 60 * 24,
		cookieCache: {
			enabled: true,
			maxAge: 60,
		},
	},

	rateLimit: {
		window: 60,
		max: 100,
		storage: "secondary-storage",
		customRules: {
			"/sign-in/email": { window: 60, max: 5 },
			"/sign-up/email": { window: 60, max: 5 },
			"/request-password-reset": { window: 60, max: 3 },
			"/magic-link/send": { window: 60, max: 3 },
		},
	},

	plugins: [
		magicLink({
			sendMagicLink: async ({ email, url }) => {
				if (!sendEmails) {
					console.log(`[magic-link] to=${email} url=${url}`);
					return;
				}
				await resend.emails.send({
					from: FROM,
					to: email,
					subject: "Your DataToVideo magic link",
					html: magicLinkEmailHtml(url),
				});
			},
			expiresIn: 60 * 15,
		}),

		twoFactor({
			issuer: "DataToVideo",
			otpOptions: {
				digits: 6,
				period: 30,
			},
		}),

		// Passkeys (WebAuthn) implemented via custom routes in /api/passkeys/*
		// using @simplewebauthn/server directly — not yet in better-auth plugins.

		admin({
			defaultRole: "user",
		}),

		dodopayments({
			client: dodoClient,
			createCustomerOnSignUp: true,
			use: [
				checkout({
					authenticatedUsersOnly: true,
					// The plugin always overwrites `return_url` with this static value
					// (or drops it entirely if unset) — the per-request `return_url` we
					// send from app/api/dodo/checkout is silently ignored either way.
					//
					// Must be absolute: the plugin builds it via
					// `new URL(successUrl, ctx.request?.url)` (see
					// @dodopayments/better-auth's chunk-*.js), and behind a reverse
					// proxy `ctx.request.url` resolves to Next's own bind address
					// (localhost:PORT) rather than the real Host header — Next.js
					// has no supported/documented way to fix that via next.config.ts
					// (experimental.trustHostHeader isn't a real validated option in
					// this version, confirmed against config-schema.js). An absolute
					// successUrl makes the `base` argument irrelevant entirely.
					successUrl: `${process.env.BETTER_AUTH_URL}/dashboard?payment=success`,
				}),
				portal(),
				webhooks({
					webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_SECRET!,
					onPaymentSucceeded: async (payload) => {
						const { metadata, payment_id: paymentId } = payload.data;
						const userId = metadata?.userId;
						const projectId = metadata?.projectId;
						const credits = Number(metadata?.credits ?? CREDITS_PER_PACK);

						if (!userId) {
							console.error("[dodo-webhook] Missing userId in metadata:", metadata);
							return;
						}

						await fulfillDodoPayment({ paymentId, userId, projectId, credits });
					},

					// Observability only — project stays DRAFT, user can just retry.
					onPaymentFailed: async (payload) => {
						console.warn("[dodo-webhook] Payment failed:", payload.data.payment_id, payload.data.metadata);
					},
					onPaymentCancelled: async (payload) => {
						console.warn("[dodo-webhook] Payment cancelled:", payload.data.payment_id, payload.data.metadata);
					},

					// Business is no-refunds (see app/terms/page.tsx) — credits are
					// intentionally NOT clawed back automatically. A forced chargeback
					// is rare enough to adjust `renderCredits` by hand; these handlers
					// exist so it's visible in logs rather than silent.
					onRefundSucceeded: async (payload) => {
						console.warn("[dodo-webhook] Refund succeeded (credits not auto-clawed-back):", payload.data.payment_id);
					},
					onDisputeOpened: async (payload) => {
						console.warn("[dodo-webhook] Dispute opened (credits not auto-clawed-back):", payload.data.payment_id);
					},
				}),
			],
		}),
	],

	advanced: {
		useSecureCookies: isProd,
		cookiePrefix: "dtv",
		database: {
			generateId: () => crypto.randomUUID(),
		},
	},
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
