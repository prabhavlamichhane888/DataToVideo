# UAT Deploy — $0/mo, step by step

Stack: Supabase (Postgres) + Upstash (Redis) + Cloudflare R2 (S3) + any Docker
VM (Oracle Always Free used here). Prod target: TBD, not this doc.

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

## 4. VM (Oracle Always Free)

1. Sign up: https://www.oracle.com/cloud/free/
2. Console → Compute → Instances → **Create instance**:
   - Image: `Ubuntu 24.04`
   - Shape → Change shape → **`Ampere (Arm)`** → `VM.Standard.A1.Flex` →
     default 1 OCPU / 6GB is fine for UAT.
     **If you get `Out of capacity for shape VM.Standard.A1.Flex`** — this
     free-tier shape gets capacity-exhausted constantly, no config fix on
     your end. Fall back: Shape → **"Specialty and previous generation"** →
     `VM.Standard.E2.1.Micro` (also Always Free-eligible, separate capacity
     pool, usually available; 1 OCPU/1GB — tight but workable for UAT, add a
     swapfile if containers get OOM-killed:
     `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab`).
   - Networking: **"Create new virtual cloud network"** if this is your
     first instance (no existing VCN to pick).
   - SSH keys: "Generate a key pair for me" → **Download private key now**,
     shown only once. (Or upload your own `.pub` if you already have a
     keypair.) Note the download path — you'll need it below.
3. **Get the public IP** (often not auto-attached):
   - Instance page → **Networking** tab → click the primary VNIC.
   - If "Public IP address" is blank: **IP administration** tab → `•••` on
     the row → **Edit** → **Reserved public IP** (not Ephemeral — ephemeral
     changes on stop/start, breaks DNS you point at it later) → **Create new
     Reserved IP Address** → defaults are fine → Save.
   - The assigned address is `<vm-ip>` for every command below.
4. Open firewall — **two places**:
   - Console → hamburger menu → **Networking → Virtual Cloud Networks** →
     your VCN → **Security Lists** → default list → **Add Ingress Rules**,
     twice (submit the form once per rule):
     ```
     Source Type: CIDR | Source CIDR: 0.0.0.0/0 | IP Protocol: TCP | Destination Port Range: 80
     Source Type: CIDR | Source CIDR: 0.0.0.0/0 | IP Protocol: TCP | Destination Port Range: 443
     ```
     (leave Source Port Range blank on both — that means "any")
   - SSH in using the key from step 2 (`-i` is required — without it ssh
     tries your default key and fails with `Permission denied (publickey)`):
     ```bash
     chmod 600 ~/Downloads/ssh-key-*.key
     ssh -i ~/Downloads/ssh-key-*.key ubuntu@<vm-ip>
     ```
     then, on the VM — Oracle blocks incoming traffic **twice**: the
     Security List above is the cloud-level firewall, but the VM's own
     OS-level `iptables` *also* defaults to dropping 80/443, independently.
     Opening only the Security List still leaves the app unreachable — both
     must be opened:
     ```bash
     sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT   # -I INPUT: insert at top of the incoming-traffic chain
     sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT  # -j ACCEPT: action = allow (default is deny)
     sudo netfilter-persistent save                        # without this the rules vanish on reboot
     ```
5. Install Docker:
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
   ```
3. Add deploy secrets:
   ```
   UAT_SSH_HOST = <VM public IP>
   UAT_SSH_USER = ubuntu
   UAT_SSH_KEY  = <private key matching step 4's public key>
   ```

## 6. Deploy

```bash
git push origin staging
```
Or: Actions tab → **Deploy UAT (Oracle VM)** → **Run workflow**.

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
4. On the VM, save them:
   ```bash
   mkdir -p ~/nginx/conf.d ~/nginx/certs
   cat > ~/nginx/certs/cert.pem   # paste Origin Certificate, Ctrl-D to save
   cat > ~/nginx/certs/key.pem    # paste Private Key, Ctrl-D to save
   ```
5. nginx config:
   ```bash
   cat > ~/nginx/conf.d/app.conf <<'EOF'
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
   EOF
   ```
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
| Port 80/443 timeout | Check Security List **and** VM iptables (step 4.3) — both, not one |
| Browser shows SSL error / 521/522 from Cloudflare | SSL/TLS mode isn't "Full (strict)", or nginx isn't running/cert paths wrong on VM — `docker logs nginx` |
| `docker exec nginx nginx -s reload` fails | `docker exec nginx nginx -t` to check config syntax first |
| Cloudflare shows "unreachable" origin | DNS A record not proxied (orange cloud) yet, or VM firewall blocking 443 — check step 4.3 |
| Worker exits immediately | `docker logs worker` — missing env var or stale image |
| First request slow / DB error | Supabase auto-paused, waking up — wait ~30s |
| `docker build` fails on ARG secrets | Must be real values at build time — `next build` imports `auth.ts` which needs them eagerly |

## Cost

$0/mo — Oracle VM free, Supabase/Upstash/R2 free tiers. Domain optional (~$10–15/yr).
