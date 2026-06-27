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
};

export default nextConfig;
