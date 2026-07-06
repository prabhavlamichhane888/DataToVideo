# Deploying to a $0/mo free-tier stack (UAT only)

This is **not for production**. It's for a UAT/test server where occasional
downtime, cold starts, and manual ops are acceptable in exchange for $0/mo
compute + $0/mo data. For production, use `docs/deployment/sevalla.md` instead.

Four free services replace Sevalla's all-in-one billing:

| This repo | Free service | Free tier limit |
|---|---|---|
| Postgres (Prisma) | **Supabase** | 500MB DB, 5GB egress, 2 projects — **pauses after 1 week idle** (auto-wakes on next connection) |
| Redis (BullMQ) | **Upstash** | 256MB, 500K commands/mo, no expiry |
| S3 storage (`app/lib/storage.ts`) | **Cloudflare R2** | 10GB storage, **no egress fee** |
| Next.js app + BullMQ worker | **Oracle Cloud Always Free VM** | 4 OCPU / 24GB RAM (Ampere A1), 200GB block storage, 10TB/mo egress — genuinely free indefinitely, no trial clock |
| Remotion Lambda render | Unaffected — stays on AWS, unrelated to this stack | |
| Resend, Dodo Payments, Google OAuth | Unaffected — external SaaS, just env vars | |

Web + worker run as two Docker containers on one Oracle VM (same `Dockerfile`
this repo already has for Sevalla — no changes needed there). Supabase/Upstash/R2
are managed elsewhere, reached over the public internet from the VM.

## Why this combo, and the one real tradeoff

Render, Railway, Fly.io were considered and ruled out: Render's free tier is
**web services only** — no free background worker, so BullMQ has nowhere free
to run. Railway and Fly.io no longer offer a perpetual free tier (trial credit
only). Oracle's Always Free compute is the only genuinely-indefinite free VM
with enough RAM to run both processes.

The tradeoff: Oracle gives you a bare VM, not a PaaS. No git-push-to-deploy,
no dashboard env var UI, no automatic SSL — you SSH in and run Docker commands
yourself. This guide covers exactly the manual steps needed.

## Prerequisites

- GitHub repo (to `git clone` or `git pull` onto the VM) — already have this.
- Real values ready for every var in `.env.example`, same five build-time vars
  called out in `sevalla.md` (`BETTER_AUTH_SECRET`, `DODO_PAYMENTS_API_KEY`,
  `DODO_PAYMENTS_WEBHOOK_SECRET`, `DODO_RENDER_PACK_PRODUCT_ID`, `RESEND_API_KEY`).
- A credit card for Oracle Cloud signup — required for identity verification
  even on the Always Free tier. You will not be charged unless you explicitly
  upgrade to Pay As You Go.
- A domain you control (optional but recommended — Better Auth's OAuth
  redirect and Dodo's webhook both want a stable HTTPS URL; a bare IP works
  but complicates SSL).

## Step 1 — Supabase Postgres

1. https://supabase.com → New project. Pick any region.
2. Project Settings → Database → Connection string → **URI** (use the
   "Transaction" pooler string if offered, port 6543; otherwise the direct
   port 5432 string works fine at UAT scale).
3. Set both `DATABASE_URL` and `DIRECT_URL` to this string (this schema has no
   separate pooler requirement, so they can be identical — same as the
   Sevalla guide).
4. **Know the pause behavior**: a free Supabase project pauses after 7 days
   with no activity. The next request after a pause auto-resumes it, but that
   first request can take 10–30s. Fine for UAT; don't rely on this for
   anything with an SLA.

## Step 2 — Upstash Redis

1. https://console.upstash.com → Create database. Pick "Regional" (not
   Global — Global is multi-region replication you don't need here), region
   close to your Oracle VM's region.
2. Database → copy the **`rediss://` URL** (TLS, port 6379) from the "Connect"
   tab — not the REST URL, `app/lib/redis.ts` speaks native Redis protocol via
   `ioredis`, not Upstash's REST API.
3. Set `UPSTASH_REDIS_URL` to that `rediss://` string. The var name is already
   generic in this repo (a holdover from local dev) — no code change needed.

## Step 3 — Cloudflare R2

1. https://dash.cloudflare.com → R2 → Create bucket. Name it (e.g.
   `datatovideo`).
2. R2 → **Manage API tokens** → Create API token → permission "Object Read &
   Write", scoped to this bucket. Copy the Access Key ID + Secret Access Key
   shown once.
3. Find your Cloudflare **Account ID** (right sidebar of the R2 dashboard, or
   any domain's Overview page). The R2 S3-compatible endpoint is always:
   ```
   https://<ACCOUNT_ID>.r2.cloudflarestorage.com
   ```
4. Bucket → Settings → **Public access** → enable via a public R2.dev subdomain
   (or attach a custom domain) — same requirement as Sevalla's object storage
   step: `uploadFile()` in this repo returns a plain public URL, there's no
   signed-URL read path.
5. Set:
   ```
   S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
   S3_FORCE_PATH_STYLE=true
   AWS_REGION=auto
   AWS_ACCESS_KEY_ID=<the R2 access key>
   AWS_SECRET_ACCESS_KEY=<the R2 secret key>
   S3_BUCKET_NAME=datatovideo
   S3_PUBLIC_URL_BASE=<the public r2.dev URL or custom domain from step 4>
   ```

## Step 4 — Oracle Cloud Always Free VM

1. https://www.oracle.com/cloud/free/ → Sign up. Card required for
   verification; select "Always Free eligible" resources only, don't
   provision anything marked Pay As You Go.
2. Console → Compute → Instances → Create instance.
   - Image: **Ubuntu 24.04** (Canonical).
   - Shape: click "Change shape" → **Ampere (Arm)** → `VM.Standard.A1.Flex` →
     set 2 OCPU / 12GB RAM (leaves headroom under the 4 OCPU/24GB free cap if
     you ever want a second small instance; or take all 4/24 for this one VM).
   - Networking: use the default VCN, assign a public IPv4 address.
   - Add your SSH public key (or let Oracle generate a key pair — download
     the private key, you can't retrieve it again after this screen).
3. **Open firewall ports** — Oracle blocks traffic twice (Security List +
   the VM's own iptables), both need updating:
   - Console → your VCN → Security Lists → default list → Add Ingress Rules:
     source `0.0.0.0/0`, TCP, ports `80` and `443` (and `22` if not already
     open for SSH).
   - SSH into the VM, then:
     ```bash
     sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
     sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
     sudo netfilter-persistent save   # or: sudo iptables-save > /etc/iptables/rules.v4
     ```
4. Install Docker:
   ```bash
   ssh ubuntu@<vm-public-ip>
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER
   # log out and back in for the group change to apply
   ```

## Step 5 — Deploy the app

1. Clone the repo onto the VM and create the production env file:
   ```bash
   git clone <your-repo-url> app && cd app
   cp .env.example .env.production
   # fill in .env.production with the real values from Steps 1-3, plus
   # Resend/Google OAuth/Dodo Payments values, and LOCAL_RENDER=false +
   # Remotion Lambda vars once that's deployed (see sevalla.md's env
   # reference table — same vars apply here)
   ```
2. Build the image, passing the five build-time secrets as `--build-arg`
   (mirrors what Sevalla's dashboard does automatically — here you do it by
   hand since there's no PaaS UI):
   ```bash
   docker build \
     --build-arg BETTER_AUTH_SECRET=$(grep ^BETTER_AUTH_SECRET .env.production | cut -d= -f2-) \
     --build-arg DODO_PAYMENTS_API_KEY=$(grep ^DODO_PAYMENTS_API_KEY .env.production | cut -d= -f2-) \
     --build-arg DODO_PAYMENTS_WEBHOOK_SECRET=$(grep ^DODO_PAYMENTS_WEBHOOK_SECRET .env.production | cut -d= -f2-) \
     --build-arg DODO_RENDER_PACK_PRODUCT_ID=$(grep ^DODO_RENDER_PACK_PRODUCT_ID .env.production | cut -d= -f2-) \
     --build-arg RESEND_API_KEY=$(grep ^RESEND_API_KEY .env.production | cut -d= -f2-) \
     -t datatovideo:latest .
   ```
3. Run both processes from the same image, on the same VM:
   ```bash
   docker network create datatovideo-net

   docker run -d --name web --network datatovideo-net \
     --env-file .env.production -p 127.0.0.1:3000:3000 \
     --restart unless-stopped \
     datatovideo:latest npm start

   docker run -d --name worker --network datatovideo-net \
     --env-file .env.production \
     --restart unless-stopped \
     datatovideo:latest npm run worker
   ```
   `--restart unless-stopped` replaces Sevalla's auto-restart behavior for the
   worker. `web` is bound to `127.0.0.1` only (not `0.0.0.0:3000`) — it's
   reached through the reverse proxy in Step 7, never directly.

## Step 6 — Migrations

Same rule as `sevalla.md`: never run `migrate deploy` from a container's
startup command (would race web + worker both booting). Run it once, by hand,
against the built image:
```bash
docker run --rm --env-file .env.production datatovideo:latest \
  npx prisma migrate deploy
```
Re-run this manually after every deploy that adds a migration.

## Step 7 — Reverse proxy + SSL

Sevalla auto-provisions HTTPS; on a bare VM you need to do it yourself.
[Caddy](https://caddyserver.com) is the simplest option — it gets a
Let's Encrypt cert automatically, no certbot cron job to maintain:

```bash
sudo docker run -d --name caddy --network datatovideo-net \
  --restart unless-stopped \
  -p 80:80 -p 443:443 \
  -v caddy_data:/data \
  -v caddy_config:/config \
  caddy:2-alpine
```

Then write a `Caddyfile` and reload it:
```
yourdomain.com {
    reverse_proxy web:3000
}
```
```bash
docker cp Caddyfile caddy:/etc/caddy/Caddyfile
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```
Caddy needs ports 80 (ACME HTTP challenge) and 443 open — same ports opened
in Step 4.3. No domain yet? Point `yourdomain.com` at the VM's public IP via
an A record first — Caddy's automatic HTTPS requires DNS to already resolve
before it can request a cert.

## Step 8 — Custom domain + callback URLs

Same caveat as Sevalla: `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, the Google
OAuth redirect URI, and the Dodo Payments webhook URL are all hardcoded to a
specific domain on the provider side. Set the real domain in `.env.production`
*before* building the image (they're baked in at build time via Next's
`NEXT_PUBLIC_*` inlining), and register the matching callback URLs:
- Google Cloud Console → OAuth client → Authorized redirect URIs →
  `https://yourdomain.com/api/auth/callback/google`
- Dodo Payments dashboard → Webhooks → `https://yourdomain.com/api/auth/dodopayments/webhooks`

## Cost recap

| Item | Cost |
|---|---|
| Oracle Always Free VM (web + worker) | $0/mo — no trial clock, indefinite |
| Supabase Postgres | $0/mo (pauses after 7 days idle) |
| Upstash Redis | $0/mo up to 500K commands/mo |
| Cloudflare R2 | $0/mo up to 10GB, no egress fee ever |
| Domain (optional) | ~$10–15/yr, not a hosting cost |
| Remotion Lambda renders | Pay-per-render on AWS, unrelated to this stack |

**Total: $0/mo** for everything this guide covers.

## Updating the deployment

No git-push auto-deploy here. Redeploy manually:
```bash
cd app && git pull
docker build --build-arg ... -t datatovideo:latest .   # same build-args as Step 5.2
docker stop web worker && docker rm web worker
# re-run the two `docker run` commands from Step 5.3
```
If the update includes a new Prisma migration, run Step 6 again first.

## Troubleshooting

- **Can't reach the app at all, port 80/443 timeout** → almost always the
  Oracle Security List, the VM's iptables, or both — see Step 4.3. Check both,
  not just one; Oracle is the one provider where this two-layer firewall trips
  people up.
- **Caddy won't get a cert** → DNS A record isn't pointing at the VM yet, or
  hasn't propagated. `dig yourdomain.com` from your laptop to confirm before
  filing it as a Caddy bug.
- **Worker container exits immediately** → check `docker logs worker`; same
  root causes as Sevalla's troubleshooting section apply (missing env var,
  `tsx` resolution — this repo's `Dockerfile` already keeps `tsx` in
  `dependencies`, so this should only happen from a stale image).
- **First request after a while is very slow / DB errors** → Supabase free
  project auto-paused (7-day idle) and is waking up. Wait ~30s and retry, not
  a bug.
- **`docker build` fails on the five `ARG` secrets** → same as Sevalla: these
  must be real values at build time, not just runtime, because `next build`
  imports `app/lib/auth.ts` which constructs clients eagerly at module scope.
