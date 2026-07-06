# Deploying to Sevalla

Sevalla (sevalla.com, a Kinsta product) is a usage-based PaaS: Kubernetes under the
hood, billed per-resource with no seat/plan tiers. It hosts applications (git or
Dockerfile), managed databases (Postgres/MySQL/MariaDB/Redis), S3-compatible object
storage, and static sites, across 25 data centers.

This guide is specific to this repo. It was validated by actually building and
booting the production Docker image locally (see "Verified locally" callouts) —
not just read off Sevalla's docs.

## Architecture mapping

| This repo | Sevalla resource | Notes |
|---|---|---|
| Next.js app (`npm start`) | **Application** — Web process | Public, HTTPS, custom domain |
| BullMQ worker (`worker/worker.ts`) | **same Application** — Background Worker process | No public port, auto-restarts, separate resource/cost from web |
| Postgres (Prisma) | **Database** — PostgreSQL | Private/internal network to the app |
| Redis (BullMQ queue) | **Database** — Redis | Private/internal network to the app |
| S3-compatible storage (`app/lib/storage.ts`) | Sevalla **Object Storage** (Cloudflare R2 under the hood) *or* keep AWS S3/your own R2 | See "Object storage" below |
| Remotion Lambda render | **Unaffected — stays on AWS** | Sevalla only hosts the Next.js app + worker; the actual video render still runs on AWS Lambda via `REMOTION_FUNCTION_NAME`/`REMOTION_SERVE_URL`. Nothing to change here. |
| Resend, Dodo Payments, Google OAuth | Unaffected — external SaaS, just env vars | |

One Application, two Processes (`web` + `worker`), built from one Docker image.
That's the whole compute footprint.

## Prerequisites

- Repo pushed to GitHub/GitLab/Bitbucket (Sevalla builds from a connected repo, or
  a container registry).
- A Sevalla account with a payment method (usage-based billing; there's a free
  trial but production usage bills immediately once it's live).
- Real values ready for every var in `.env.example` — Dodo Payments, Resend,
  Google OAuth, and Remotion Lambda in particular take a few minutes each to
  provision and are needed before the first successful build (see "Build-time
  environment variables" below — the build will fail without them, not just run
  degraded).

## What's already been fixed in this repo for Sevalla

Deploying surfaced three real bugs, fixed as part of adding this guide (not
Sevalla-specific — the second one would have broken any Docker/Dockerfile-based
host, and the first would've broken it on Railway, Fly, or anywhere else that
prunes devDependencies):

1. **`tsx` was a devDependency.** The worker process runs `npm run worker` →
   `tsx worker/worker.ts` in production. Any host that installs with
   `NODE_ENV=production` (most do) would prune `tsx` and the worker process
   would crash-loop on boot. Moved to `dependencies` in `package.json`.
2. **`app/lib/storage.ts` never read `S3_ENDPOINT`/`S3_FORCE_PATH_STYLE`.**
   `.env.example` documents these as how you point production at a non-AWS
   S3-compatible provider (R2, B2, Sevalla Object Storage), but the S3 client
   constructor silently ignored them and always talked to real AWS S3. Fixed —
   now honors both.
3. **`/sign-in` failed `next build` outright.** It calls `useSearchParams()` in a
   client component with no `<Suspense>` boundary, which Next.js 15 treats as a
   hard prerender error, not a warning. This breaks `next build` on **any**
   host (Vercel included) — Sevalla just happened to be where it was caught.
   Fixed by wrapping the page body in `<Suspense>`.

A `Dockerfile` and `.dockerignore` were also added — this repo had neither.

## Build-time environment variables (the sharpest edge)

`next build` statically collects page data for every API route. That import
chain reaches `app/lib/auth.ts`, which:

- Constructs a `Resend` client at module scope (throws if the key is missing).
- Throws immediately if `BETTER_AUTH_SECRET`, `DODO_PAYMENTS_API_KEY`,
  `DODO_PAYMENTS_WEBHOOK_SECRET`, or `DODO_RENDER_PACK_PRODUCT_ID` are unset.

So **these five vars must be real at build time, not just runtime**:

```
BETTER_AUTH_SECRET
DODO_PAYMENTS_API_KEY
DODO_PAYMENTS_WEBHOOK_SECRET
DODO_RENDER_PACK_PRODUCT_ID
RESEND_API_KEY
```

Sevalla lets you mark each environment variable as available at "Runtime",
"Build", or both — do this in the Application's **Environment Variables** tab,
check both boxes for these five. The Dockerfile declares them as `ARG`s (not
`ENV`) right before the `npm run build` step specifically so they're available
to that build step but never persisted into the final image's runtime
environment or layers — Sevalla docs confirm Dockerfile builds require this
explicit `ARG` pattern to receive build-time variables at all.

You'll see `docker build` flag these as `SecretsUsedInArgOrEnv` warnings. That's
expected and fine here: the values only exist in the intermediate build layer
used for `npm run build`, not in the shipped image or its runtime env — this is
the correct, minimal-exposure way to satisfy a build-time-only requirement.
(Don't add more vars as `ARG` than necessary; everything else — `DATABASE_URL`,
`UPSTASH_REDIS_URL`, AWS/S3 creds, etc. — only needs to be a **runtime**
variable, since nothing at build time touches them. You'll see noisy
`ECONNREFUSED 127.0.0.1:6379` retry logs during the build from the Redis client
being constructed at import time too — harmless, it doesn't fail the build,
just log noise from `ioredis`'s retry strategy.)

**Verified locally**: `docker build` with dummy values for these five vars
completes; `docker run` boots and serves `/sign-in` with `HTTP 200`.

## Step 1 — Postgres database

1. Sevalla dashboard → **Databases** → Add a database → PostgreSQL.
2. Same region you'll put the Application in (internal/private networking is
   only available within the same region).
3. Sevalla auto-generates the connection string. Add an **internal connection**
   to your Application once it exists (step 4) — this auto-populates
   `DATABASE_URL`-shaped env vars on the app side. Set both `DATABASE_URL` and
   `DIRECT_URL` (Prisma) to it; this schema doesn't use a separate pooler, so
   they can be identical.
4. Leave **external connections disabled** unless you need to run
   `prisma studio` or a migration from your laptop against prod — enable it
   temporarily, with an IP allowlist (your IP only), and disable it again after.

## Step 2 — Redis database

1. **Databases** → Add a database → Redis. Same region as the app.
2. Internal connection → populates the Redis URL. Map it to `UPSTASH_REDIS_URL`
   (the var name in this repo is a holdover from local dev defaulting to
   Upstash; `app/lib/redis.ts` just treats it as a generic `redis://` URL, any
   Redis works).
3. External access: leave disabled. Nothing outside the app/worker needs to
   reach this Redis.

## Step 3 — Object storage

Two options, both work with `app/lib/storage.ts` as of the fix above:

- **Sevalla Object Storage** (Cloudflare R2-backed, S3-compatible, $0.02/GB/mo,
  **no ingress/egress fees**). Simplest — one bill, one dashboard. Set:
  ```
  S3_ENDPOINT=<the R2/Sevalla endpoint from the dashboard>
  S3_FORCE_PATH_STYLE=true
  S3_BUCKET_NAME=<your bucket>
  S3_PUBLIC_URL_BASE=<its public URL>
  AWS_ACCESS_KEY_ID=<generated key>
  AWS_SECRET_ACCESS_KEY=<generated secret>
  ```
- **Real AWS S3** (if you want it in the same account as Remotion Lambda's
  output bucket): leave `S3_ENDPOINT` unset, `S3_FORCE_PATH_STYLE=false`, use
  real AWS creds/region.

Either way, make the bucket's uploaded objects publicly readable (or front it
with a CDN) — `uploadFile()` returns a plain public URL, there's no signed-URL
read path in this codebase.

## Step 4 — Create the Application

1. **Applications** → Add application → connect the GitHub repo → select this
   branch.
2. Build method: **Dockerfile** (the one at repo root). Buildpacks/Nixpacks
   would also auto-detect Next.js, but you'd lose the ability to run the worker
   from the same build — Dockerfile keeps both processes on one image, one
   build.
3. Environment variables: copy every var from `.env.example` with real
   production values. Mark the five listed above as **Build + Runtime**;
   everything else as **Runtime** only.
4. First deploy. Watch the build log for the five build-time vars — a missing
   one fails with the exact `Error: <VAR> env var is required` or
   `Missing API key` message from the section above, so it's easy to diagnose.

## Step 5 — Add the worker process

1. Application → **Processes** tab.
2. Add process → name `worker` → start command `npm run worker` → same image
   (no separate build). No port to expose — it's a Background Worker, Sevalla
   already knows not to route traffic to it.
3. Give it its own resource size independent of the web process — a render
   pipeline worker doing xlsx parsing + kicking off Lambda renders is I/O-bound,
   not CPU-bound; start small (see "Cost" below) and watch memory under load
   before sizing up.

## Step 6 — Migrations

There's no Sevalla-native "release phase" hook like Heroku's. Two options:

- **One-off Job** (Sevalla bills Jobs only for actual execution time): run
  `npx prisma migrate deploy` as a Job against the same image, after each
  deploy that includes a new migration. This is the safer default — explicit,
  not accidentally skipped.
- Add it as a `release` step if/when Sevalla exposes a pre-traffic hook for
  Applications — check `docs.sevalla.com/applications/pipelines` at deploy time,
  this guide was written before confirming whether that page covers it.

Don't run migrations from `postinstall` or on every container boot — with two
processes (web + worker) both starting from the same image, that'd race two
`migrate deploy` invocations against each other on every deploy/restart.

## Step 7 — Custom domain

Application → **Domains** → add your domain → point its CNAME/A record per
Sevalla's instructions → SSL is provisioned automatically. Update
`BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the final domain, and add the
matching Google OAuth redirect URI
(`https://yourdomain.com/api/auth/callback/google`) and Dodo Payments webhook
URL (`https://yourdomain.com/api/auth/dodopayments/webhooks`) before going live
— both are hardcoded to a specific URL on the provider side and won't
retroactively follow a domain change.

## Security checklist

- **Never commit real secrets.** `.env.example` ships placeholders only —
  confirmed clean.
- **Database external access off by default.** Only flip it on temporarily,
  with an IP allowlist, for one-off manual work.
- **Redis external access off**, always — nothing outside this app needs it.
- **Rotate `BETTER_AUTH_SECRET` only with a plan**: it signs session tokens;
  rotating it invalidates every logged-in session at once.
- **Webhook secrets** (`DODO_PAYMENTS_WEBHOOK_SECRET`, and
  `STRIPE_WEBHOOK_SECRET` if you ever re-enable Stripe) must be the value
  Sevalla's *production* URL generated — the one from local `ngrok`/Stripe CLI
  testing is different and won't verify signatures from real traffic.
- **`BETTER_AUTH_URL`/`NEXT_PUBLIC_APP_URL` must be the real HTTPS domain** in
  production — Better Auth uses these for redirect/callback validation;
  leaving them as `localhost` is an open-redirect-shaped footgun, not just a
  functional bug.
- Sevalla lists SOC 2 Type II and ISO 27001 for the platform itself; that
  covers their infrastructure, not this app's own auth/webhook hygiene above.

## Cost-saving checklist

- **Internal/private networking for DB and Redis, always.** Same-region
  internal connections stay off the public network — faster, and Sevalla's
  documented $0.10/GB egress only applies to public traffic, not internal.
- **Size the worker separately from the web process, and small first.** It's
  not serving requests — it validates spreadsheets and kicks off async Lambda
  renders. Don't default it to the same pod size as web.
- **Prefer Sevalla Object Storage (R2) or direct R2 over AWS S3** for uploaded
  assets: $0.02/GB/mo with **no egress fee**, versus AWS S3's per-GB egress.
  Keep the Remotion Lambda output bucket on AWS since Lambda has to write there
  anyway — no benefit moving that half.
- **Don't enable autoscaling until you have real traffic data.** Pay-as-you-go
  means an autoscaler reacting to a traffic spike (or a bug causing one) scales
  cost right along with it. Start with fixed instance counts, turn on
  autoscaling deliberately once you know your actual load shape.
- **Watch build minutes** ($0.02/min in Sevalla's docs) if you push often —
  `npm ci` + `prisma generate` + `next build` in this repo's Dockerfile takes
  roughly 60–90s locally; CI-triggered rebuilds on every push add up faster
  than the compute itself for a low-traffic app.
- Confirm current instance-size pricing in Sevalla's own calculator
  (sevalla.com/pricing/calculator) before committing to a size — the numbers
  in Sevalla's docs at the time of writing were presented as illustrative
  examples (e.g. "S2: 1 CPU / 2 GB — $40/mo"), not a guaranteed current price
  list.

## Environment variable reference

Full list is `.env.example` at repo root — copy it and fill in real values.
Quick reference for what changes between local dev and Sevalla prod:

| Var | Local dev | Sevalla prod |
|---|---|---|
| `DATABASE_URL` / `DIRECT_URL` | Docker Postgres | Sevalla Postgres internal connection string |
| `UPSTASH_REDIS_URL` | Docker Redis | Sevalla Redis internal connection string |
| `S3_ENDPOINT` / `S3_FORCE_PATH_STYLE` | MinIO (`http://localhost:9000`, `true`) | R2/Sevalla Object Storage endpoint, `true` — or unset + `false` for real AWS S3 |
| `LOCAL_RENDER` | `true` | `false` |
| `REMOTION_FUNCTION_NAME` / `REMOTION_SERVE_URL` | unset | from `npx remotion lambda functions deploy` / `sites create` — done once, independent of Sevalla |
| `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://yourdomain.com` |
| `BETTER_AUTH_SECRET`, `DODO_*`, `RESEND_API_KEY` | test/dev values | real prod values — **and marked Build+Runtime in Sevalla**, see above |

## Troubleshooting

- **Build fails with `env var is required` or `Missing API key`** → one of the
  five build-time vars isn't marked "available at build" in Sevalla's env var
  settings. See "Build-time environment variables" above.
- **Build fails on `prisma generate` / OpenSSL** → covered by the Dockerfile
  already (`apt-get install openssl`); if you swap the base image, check
  Prisma's OpenSSL detection still works on it.
- **Worker process crash-loops with `tsx: not found`** → confirms `tsx` isn't
  in `dependencies` on whatever image is actually running — check you're
  running the fixed `package.json`, not a cached/older image.
- **App boots but every DB call fails** → check the internal connection
  actually populated `DATABASE_URL` in the Application's env vars, and that
  both app and database are in the **same region** (internal networking
  requires it).
- Sevalla's own troubleshooting docs: `docs.sevalla.com/support/failed-deployment`,
  `docs.sevalla.com/support/connection-errors`.
