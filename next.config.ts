import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },

  typescript: {
    ignoreBuildErrors: true,
  },

  // kysely and its adapter are not used at runtime (Prisma is the adapter),
  // but better-auth ships them as hard deps. Keep them external so turbopack
  // skips static-export analysis (DEFAULT_MIGRATION_LOCK_TABLE moved to
  // kysely/migration in v0.29.x and is missing from the main index).
  serverExternalPackages: ['kysely', '@better-auth/kysely-adapter'],

  // Behind nginx: without this, Next.js builds each request's internal URL
  // from its own bind address (next start -p 3000 -> "localhost:3000")
  // instead of the real Host header nginx forwards. Anything that derives
  // an absolute URL from the request (e.g. Dodo's checkout return_url)
  // silently gets the wrong domain otherwise.
  experimental: {
    trustHostHeader: true,
  },

  async headers() {
    return [
      {
        // token lives in the query string here — strip it from Referer on outbound requests
        source: '/reset-password',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
    ];
  },
};

export default nextConfig;
