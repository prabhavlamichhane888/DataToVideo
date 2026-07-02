'use client'

import { createAuthClient } from 'better-auth/react'
import {
  twoFactorClient,
  magicLinkClient,
} from 'better-auth/client/plugins'
import { dodopaymentsClient } from '@dodopayments/better-auth/client'

export const authClient = createAuthClient({
  // No baseURL: falls back to same-origin relative requests ('/api/auth').
  // Hardcoding localhost:3000 broke sign-in when the app is loaded through
  // a tunnel (ngrok) — browser blocked the cross-origin/private-network fetch.
  plugins: [
    twoFactorClient({
      twoFactorPage: '/account/two-factor/verify',
    }),
    magicLinkClient(),
    dodopaymentsClient(),
  ],
})

export const { signIn, signUp, signOut, useSession } = authClient
