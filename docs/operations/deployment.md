# Deployment Guide: Single VPS

This guide describes deploying Deepak Stores to a single VPS (Hetzner,
DigitalOcean, Linode, etc.) running Ubuntu with Docker and Docker Compose.
It implements Phase 6 of the implementation plan and the release process in
[quality-and-operations.md](../quality-and-operations.md).

## 1. Server preparation

1. Provision a VPS (2 vCPU / 4 GB RAM is a comfortable minimum for the full
   Compose stack at modest traffic).
2. Create a non-root deploy user with sudo access; disable password SSH login
   and use key authentication only.
3. Install Docker and the Compose plugin:

   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   ```

4. Enable a firewall allowing only SSH, HTTP, and HTTPS:

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

5. Point DNS A records for your domain (and API domain if separate) at the
   VPS IP.

## 2. First deployment

```bash
git clone <repository-url> /srv/deepak-stores
cd /srv/deepak-stores
git switch main
cp .env.example .env
```

Edit `.env` and set at minimum:

| Variable | Value |
| --- | --- |
| `ENVIRONMENT` | `production` |
| `JWT_SECRET_KEY` | Random ≥32-char secret (`openssl rand -hex 32`) |
| `POSTGRES_PASSWORD` | Strong random password |
| `RABBITMQ_URL` | `amqp://<user>:<pass>@rabbitmq:5672//` — also set the same credentials as `RABBITMQ_DEFAULT_USER/PASS` for the rabbitmq service |
| `REDIS_URL` | `redis://redis:6379/0` |
| `CORS_ORIGINS` | `https://your-domain.example` only |
| `VITE_API_URL` | `https://your-domain.example` |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | Gmail sender and its Google App Password; required for verification/reset OTPs |
| `SMTP_FROM_EMAIL` | Sender address shown in authentication emails |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USE_TLS` | Gmail defaults: `smtp.gmail.com`, `587`, `true` |

Configure and test SMTP before applying the email-verification migration.
Every existing account is unverified after that migration and needs a working
OTP email plus Celery worker to sign in again.

Edit `deploy/nginx/default.conf`: replace `deepak-stores.example.com` with
your real domain.

### TLS certificates (Let's Encrypt)

Before starting the proxy, issue certificates with certbot standalone:

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d your-domain.example
mkdir -p deploy/certs
sudo cp /etc/letsencrypt/live/your-domain.example/fullchain.pem deploy/certs/
sudo cp /etc/letsencrypt/live/your-domain.example/privkey.pem deploy/certs/
```

Renewal: add a cron entry that renews, copies the new certificates into
`deploy/certs`, and restarts the proxy:

```bash
sudo certbot renew --deploy-hook "cp -L /etc/letsencrypt/live/your-domain.example/*.pem /srv/deepak-stores/deploy/certs/ && docker restart deepak-stores-proxy"
```

### Start the stack

```bash
# Build images tagged for this release
git rev-parse --short HEAD   # record this as the release tag
docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# Run migrations ONCE, as an explicit job (never on every container start)
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm web \
    uv run alembic upgrade head

# Start everything
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## 3. Release checklist

Follow [quality-and-operations.md](../quality-and-operations.md):

1. Confirm CI, tests, and image builds pass for the release commit.
2. Back up the production database (`scripts/backup_db.sh`) and confirm a
   verified restore procedure exists (see [backup-and-restore.md](backup-and-restore.md)).
3. Run migrations once as a release job (`run --rm web uv run alembic upgrade head`).
4. Deploy API, worker, Beat, and frontend images with the recorded image tag.
5. Verify `/health`, the public catalogue, order creation, worker execution,
   and staff login.
6. Record deployment time, migration revision, verifier, and rollback image tag.

## 4. Rollback

1. Check out the previous known-good release tag.
2. Rebuild images for that tag (or pull the recorded previous image tag).
3. `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d`.
4. If the release included a migration, restore the pre-release database
   backup only after confirming the data impact (see backup-and-restore).

Practise this on staging first: break a harmless health-check response, roll
back to the known-good image, and verify recovery.

## 5. Production access

- Only the deploy user and designated staff have SSH access to the VPS.
- When a staff member leaves: remove their SSH key, rotate
  `JWT_SECRET_KEY`, database, and RabbitMQ passwords, and deactivate their
  staff account in the application.
