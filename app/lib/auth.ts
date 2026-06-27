import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { magicLink, twoFactor, admin } from 'better-auth/plugins'
import { prisma } from './db'

const isProd = process.env.NODE_ENV === 'production'

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),

  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,

  trustedOrigins: [
    process.env.BETTER_AUTH_URL!,
    ...(isProd ? [] : ['http://localhost:3000']),
  ].filter(Boolean),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    sendResetPassword: async ({ user, url }) => {
      if (!isProd) {
        console.log(`[reset-password] to=${user.email} url=${url}`)
        return
      }
      throw new Error('Email provider not configured. Set RESEND_API_KEY and wire up sendResetPassword.')
    },
    resetPasswordTokenExpiresIn: 60 * 60,
  },

  user: {
    changeEmail: {
      enabled: true,
      sendChangeEmailVerification: async ({ user, newEmail, url }: { user: { email: string }; newEmail: string; url: string }) => {
        if (!isProd) {
          console.log(`[change-email] to=${user.email} newEmail=${newEmail} url=${url}`)
          return
        }
        throw new Error('Email provider not configured. Set RESEND_API_KEY and wire up sendChangeEmailVerification.')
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
      maxAge: 5 * 60,
    },
  },

  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
      '/request-password-reset': { window: 60, max: 3 },
      '/magic-link/send': { window: 60, max: 3 },
    },
  },

  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        // TODO: replace with Resend/Nodemailer once RESEND_API_KEY is set
        if (!isProd) {
          console.log(`[magic-link] to=${email} url=${url}`)
          return
        }
        // Production guard — prevents silent no-ops
        throw new Error('Email provider not configured. Set RESEND_API_KEY and wire up sendMagicLink.')
      },
      expiresIn: 60 * 15, // 15 min
    }),

    twoFactor({
      issuer: 'DataToVideo',
      otpOptions: {
        digits: 6,
        period: 30,
      },
    }),

    // Passkeys (WebAuthn) implemented via custom routes in /api/passkeys/*
    // using @simplewebauthn/server directly — not yet in better-auth plugins.

    admin({
      defaultRole: 'user',
    }),
  ],

  advanced: {
    useSecureCookies: isProd,
    cookiePrefix: 'dtv',
    generateId: () => crypto.randomUUID(),
  },
})

export type Session = typeof auth.$Infer.Session
export type User = typeof auth.$Infer.Session.user
