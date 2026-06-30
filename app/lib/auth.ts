import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink, twoFactor, admin } from "better-auth/plugins";
import { Resend } from "resend";
import { prisma } from "./db";
import { redisConnection } from "./queue";
import {
  verificationEmailHtml,
  resetPasswordEmailHtml,
  magicLinkEmailHtml,
  changeEmailHtml,
} from "./email";

if (!process.env.BETTER_AUTH_SECRET) {
	throw new Error("BETTER_AUTH_SECRET env var is required");
}

const isProd = process.env.NODE_ENV === "production";
const sendEmails = isProd || process.env.SEND_EMAILS === "true";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM ?? "DataToVideo <onboarding@resend.dev>";

export const auth = betterAuth({
	database: prismaAdapter(prisma, { provider: "postgresql" }),

	secret: process.env.BETTER_AUTH_SECRET!,
	baseURL: process.env.BETTER_AUTH_URL!,

	trustedOrigins: [
		process.env.BETTER_AUTH_URL!,
		...(isProd ? [] : ["http://localhost:3000"]),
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
