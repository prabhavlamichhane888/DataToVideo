# UAT Deploy — step by step

Stack: Supabase (Postgres) + Upstash (Redis) + Cloudflare R2 (S3) + any Docker
VM (Alibaba Cloud ECS used here — real Remotion renders need real RAM, so
this isn't a $0 free-tier box, just a cloud-agnostic small VPS). Prod
target: TBD, not this doc.

---

## 1. Supabase (Postgres)

1. Go to https://supabase.com → **New project**.
2. Project Settings → Database → Connection string → **URI**. Copy it.
3. Save as both:
   ```
   DATABASE_URL=<the URI>
   DIRECT_URL=<same URI>
   ```
4. Note: free project pauses after 7 days idle, auto-wakes in 10–30s on next request.

## 2. Upstash (Redis)

1. Go to https://console.upstash.com → **Create database** → type **Regional**.
2. Connect tab → copy the **`rediss://` URL** (not the REST URL).
3. Save as:
   ```
   UPSTASH_REDIS_URL=<the rediss:// URL>
   ```

## 3. Cloudflare R2 (S3 storage)

1. Go to https://dash.cloudflare.com → R2 → **Create bucket** → name it `datatovideo`.
2. R2 → **Manage API tokens** → **Create API token** → permission "Object Read & Write", scope to this bucket. Copy Access Key ID + Secret.
3. Copy your **Account ID** (R2 dashboard sidebar).
4. Bucket → Settings → **Public access** → enable (R2.dev subdomain or custom domain).
5. Save:
   ```
   S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
   S3_FORCE_PATH_STYLE=true
   AWS_REGION=auto
   AWS_ACCESS_KEY_ID=<R2 access key>
   AWS_SECRET_ACCESS_KEY=<R2 secret key>
   S3_BUCKET_NAME=datatovideo
   S3_PUBLIC_URL_BASE=<public R2.dev URL or custom domain from step 4>
   ```

## 4. VM (Alibaba Cloud ECS)

Real Remotion renders (`LOCAL_RENDER=true` still launches headless Chromium,
not a mock) need real RAM — minimum **2 vCPU / 4GB**, e.g. `ecs.t6-c1m2.large`
or `ecs.e-c1m2.large`. A 1GB free-tier box will OOM or swap-thrash during a
render.

1. Sign up / log in: https://www.alibabacloud.com
2. **Create a key pair first** — Console → ECS → Network & Security →
   **Key Pairs** → **Create Key Pair** → download the `.pem` private key
   immediately, shown only once.
3. Console → ECS → **Create Instance**:
   - Image: Ubuntu 24.04
   - Instance type: 2 vCPU / 4GB minimum (see above)
   - Logon Credentials: **Key Pair** → select the one from step 2 (not
     Password, not "Create later")
   - Networking: assign a public IP (checkbox at creation, or attach an
     EIP after — either way note the address, it's `<vm-ip>` below)
4. Open the firewall — Alibaba uses a **single** layer (Security Group), no
   Oracle-style double firewall to worry about:
   - Console → ECS → **Security Groups** → your group → **Add Rule**
     (Inbound), once each:
     ```
     Protocol: SSH (22)  | Source: 0.0.0.0/0 | Action: Allow
     Protocol: TCP (80)  | Source: 0.0.0.0/0 | Action: Allow
     Protocol: TCP (443) | Source: 0.0.0.0/0 | Action: Allow
     ```
5. SSH in — login user depends on the image (this Ubuntu image uses
   `ecs-user`, a sudo-enabled non-root user, not `root`, not `ubuntu`; check
   your instance's image docs if unsure), and the downloaded key needs `-i`:
   ```bash
   chmod 600 ~/Downloads/your-key.pem
   ssh -i ~/Downloads/your-key.pem ecs-user@<vm-ip>
   ```
6. Install Docker:
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER
   # log out, log back in
   ```

## 5. GitHub setup (secrets, once)

1. Repo → **Settings → Environments → New environment** → name `staging`.
2. Add environment secrets (values from steps 1–3):
   ```
   DATABASE_URL
   DIRECT_URL
   UPSTASH_REDIS_URL
   BETTER_AUTH_SECRET
   BETTER_AUTH_URL
   NEXT_PUBLIC_APP_URL
   RESEND_API_KEY
   RESEND_FROM_EMAIL
   GOOGLE_CLIENT_ID
   GOOGLE_CLIENT_SECRET
   S3_ENDPOINT
   S3_FORCE_PATH_STYLE
   AWS_REGION
   AWS_ACCESS_KEY_ID
   AWS_SECRET_ACCESS_KEY
   S3_BUCKET_NAME
   S3_PUBLIC_URL_BASE
   <!-- Skip it -->
   LOCAL_RENDER
   REMOTION_AWS_ACCESS_KEY_ID
   REMOTION_AWS_SECRET_ACCESS_KEY
   REMOTION_FUNCTION_NAME
   REMOTION_SERVE_URL
   <!-- Skip end -->
   DODO_PAYMENTS_API_KEY
   DODO_PAYMENTS_WEBHOOK_SECRET
   DODO_RENDER_PACK_PRODUCT_ID
   DODO_TEST_MODE
   ```
   `DODO_TEST_MODE=true` forces Dodo's Test Mode even though the container
   runs `NODE_ENV=production` (which would otherwise force Live Mode) — set
   this if `DODO_PAYMENTS_API_KEY` is a Test Mode key, which it is unless
   you've completed Dodo's business verification.
3. Add deploy secrets:
   ```
   UAT_SSH_HOST = <VM public IP>
   UAT_SSH_USER = ecs-user   (check your instance — may differ by image)
   UAT_SSH_KEY  = <private key matching step 4's public key>
   ```

## 6. Deploy

```bash
git push origin staging
```
Or: Actions tab → **Deploy UAT** → **Run workflow**.

Workflow runs `build` (lint + `next build`, dummy env — no real secrets) first;
`deploy` (SSH) only runs if that passes. Nothing to run by hand:
```bash
git reset --hard origin/staging
# writes .env.production from GitHub secrets
docker build --build-arg BETTER_AUTH_SECRET=... [4 more] -t datatovideo:latest .
docker run --rm --env-file .env.production datatovideo:latest npx prisma migrate deploy
docker stop web worker && docker rm web worker
docker run -d --name web --network datatovideo-net --env-file .env.production -p 127.0.0.1:3000:3000 --restart unless-stopped datatovideo:latest npm start
docker run -d --name worker --network datatovideo-net --env-file .env.production --restart unless-stopped datatovideo:latest npm run worker
```

## 7. Reverse proxy + SSL — nginx + Cloudflare Origin Cert (once, on the VM)

Needs your domain's DNS on Cloudflare (already true here — R2 is Cloudflare
too). No certbot, no renewal cron — Cloudflare's Origin CA cert is valid 15
years.

1. Cloudflare dashboard → your domain → DNS → add `A` record for
   `yourdomain.com` → VM IP → **proxy status: Proxied (orange cloud)**.
2. Cloudflare dashboard → SSL/TLS → Overview → set mode to **Full (strict)**.
3. SSL/TLS → Origin Server → **Create Certificate** → keep defaults (RSA,
   15 years, hostnames `yourdomain.com` + `*.yourdomain.com`) → **Create**.
   Copy the **Origin Certificate** and **Private Key** shown (only shown once).
4. On the VM, save them — use `nano`, not `cat` heredocs. Heredocs pasted
   into an interactive SSH session are fragile (terminal echo/bracketed-paste
   timing breaks the closing marker); `nano` doesn't have that problem:
   ```bash
   mkdir -p ~/nginx/conf.d ~/nginx/certs
   nano ~/nginx/certs/cert.pem
   ```
   Paste the Origin Certificate, `Ctrl-O` then Enter to save, `Ctrl-X` to exit.
   Repeat for the key:
   ```bash
   nano ~/nginx/certs/key.pem
   ```
   Paste the Private Key, save and exit the same way.
5. nginx config — same `nano` approach:
   ```bash
   nano ~/nginx/conf.d/app.conf
   ```
   Paste:
   ```
   server {
       listen 80;
       server_name yourdomain.com;
       return 301 https://$host$request_uri;
   }
   server {
       listen 443 ssl;
       server_name yourdomain.com;

       ssl_certificate     /etc/nginx/certs/cert.pem;
       ssl_certificate_key /etc/nginx/certs/key.pem;

       location / {
           proxy_pass http://web:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
   Save (`Ctrl-O`, Enter) and exit (`Ctrl-X`).
6. Start nginx:
   ```bash
   docker network create datatovideo-net 2>/dev/null || true
   docker run -d --name nginx --network datatovideo-net --restart unless-stopped \
     -p 80:80 -p 443:443 \
     -v ~/nginx/conf.d:/etc/nginx/conf.d \
     -v ~/nginx/certs:/etc/nginx/certs:ro \
     nginx:alpine
   ```

Real public traffic terminates TLS at Cloudflare's edge (their cert, trusted
by browsers); this Origin Cert only encrypts the Cloudflare-to-VM hop and
isn't publicly trusted on its own — that's expected, not a bug, and why
"Full (strict)" mode is required (not "Full").

## 8. Domain callbacks

- Google Cloud Console → OAuth client → Authorized redirect URIs → `https://yourdomain.com/api/auth/callback/google`
- Dodo Payments dashboard → Webhooks → `https://yourdomain.com/api/auth/dodopayments/webhooks`

---

## Rotate a secret

1. Update value in **Settings → Environments → staging**.
2. Re-run workflow (push or Actions → re-run).

Emergency (leaked key): SSH in, edit `.env.production` by hand, `docker restart web worker` — then still rotate the GitHub secret so next deploy doesn't revert it.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Port 80/443 timeout | Check the Security Group inbound rules (step 4.4) |
| Browser shows SSL error / 521/522 from Cloudflare | SSL/TLS mode isn't "Full (strict)", or nginx isn't running/cert paths wrong on VM — `docker logs nginx` |
| `docker exec nginx nginx -s reload` fails | `docker exec nginx nginx -t` to check config syntax first |
| Cloudflare shows "unreachable" origin | DNS A record not proxied (orange cloud) yet, or Security Group blocking 443 — check step 4.4 |
| Worker exits immediately | `docker logs worker` — missing env var or stale image |
| First request slow / DB error | Supabase auto-paused, waking up — wait ~30s |
| `docker build` fails on ARG secrets | Must be real values at build time — `next build` imports `auth.ts` which needs them eagerly |

## Cost

Supabase/Upstash/R2 free tiers = $0/mo for those three. VM is a small paid
Alibaba ECS instance (2 vCPU/4GB, real render workload needs the RAM) — check
Alibaba's current on-demand or PAYG pricing for that instance type. Domain
optional (~$10–15/yr).
