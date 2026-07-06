# Single image, two Sevalla processes:
#   web    -> npm start   (next start, serves the app)
#   worker -> npm run worker  (BullMQ worker, no exposed port)
# Kept as one non-pruned image (not a multi-stage/standalone build) because the
# worker process needs the full node_modules tree (tsx, bullmq, prisma client) —
# Next's standalone output only traces deps reachable from the Next.js server,
# which would silently drop everything the worker needs.
FROM node:22-slim

WORKDIR /app

# Prisma's query engine needs libssl at generate time — node:22-slim doesn't ship it.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# prisma/ must exist before `npm ci`, since its postinstall script runs
# `prisma generate` and that fails without a schema file to read.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

COPY . .

# `next build` statically collects page data for every API route, which imports
# app/lib/auth.ts — and that module constructs its Resend client and throws on
# missing secrets immediately at import time. So unlike most env vars, these
# five must be marked "available at build time" in Sevalla's dashboard, not
# just runtime. ARG (not ENV) keeps them out of the final image layers/runtime
# env — only this RUN step sees them.
ARG BETTER_AUTH_SECRET
ARG DODO_PAYMENTS_API_KEY
ARG DODO_PAYMENTS_WEBHOOK_SECRET
ARG DODO_RENDER_PACK_PRODUCT_ID
ARG RESEND_API_KEY
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
