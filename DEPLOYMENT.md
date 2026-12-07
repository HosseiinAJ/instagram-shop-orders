# Production deployment

Production runs entirely in Docker. The Ubuntu host only needs Git, Docker Engine, and the Docker Compose plugin.

## Before the first deployment

Point the DNS `A` records for `pagepilot.ir` and `www.pagepilot.ir` to the server, allow inbound TCP ports 80 and 443, and keep PostgreSQL and port 3000 closed. Compose does not publish either of those internal ports.

Clone the repository, create the untracked production environment file, and replace every example value:

```bash
git clone <repository-url> instagram-shop-orders
cd instagram-shop-orders
cp .env.production.example .env
chmod 600 .env
```

`POSTGRES_PASSWORD` and the password embedded in `DATABASE_URL` must represent the same value. URL-encode reserved characters in `DATABASE_URL`. Keep `postgres` as its hostname.

The production domain values must be:

```dotenv
DOMAIN="pagepilot.ir"
WWW_DOMAIN="www.pagepilot.ir"
NEXT_PUBLIC_SITE_URL="https://pagepilot.ir"
LETSENCRYPT_EMAIL="your-real-email@example.com"
```

Use an email address you monitor for Let's Encrypt expiry and account notices. Do not add production passwords or credentials to Git.

### ArvanCloud during certificate issuance

Both the apex and `www` DNS records must resolve to this server before requesting the certificate. If the ArvanCloud cloud/CDN proxy is enabled for either record, temporarily turn the cloud off for both records (DNS-only mode), wait until public DNS returns the origin server IP, and then run `certbot-init`. This removes CDN redirects, cache, and WAF behavior from the HTTP-01 validation path.

After issuance and the Nginx reload, verify HTTPS on both hostnames before turning the cloud proxy back on. If you re-enable it, configure ArvanCloud to connect to the origin over HTTPS and keep `/.well-known/acme-challenge/*` uncached and reachable so automatic renewal can use the same HTTP-01 webroot flow. Do not use an HTTP-only/flexible origin mode after Nginx starts redirecting HTTP to HTTPS.

## First deployment

Build the application, migration tools, and proxy images:

```bash
docker compose build app tools nginx
```

Start PostgreSQL, run committed production migrations once, and then start the application and HTTP proxy:

```bash
docker compose up -d postgres
docker compose run --rm tools
docker compose up -d app nginx
```

Obtain the first Let's Encrypt certificate after DNS is resolving to this server:

```bash
docker compose run --rm certbot-init
docker compose exec nginx /usr/local/bin/configure-nginx
docker compose exec nginx nginx -t
docker compose exec nginx nginx -s reload
docker compose up -d certbot
docker compose ps
```

The `certbot-init` service requests one certificate containing both `pagepilot.ir` and `www.pagepilot.ir`, with the deterministic certificate name `pagepilot.ir`. Nginx initially serves the application over HTTP so the ACME webroot challenge can succeed. After certificate issuance, the configuration command switches Nginx to HTTPS, redirects all HTTP traffic to `https://pagepilot.ir`, and redirects HTTPS requests for `www.pagepilot.ir` to the same canonical host. The ACME challenge path remains available over HTTP.

## Future deployments

Build the new images, apply migrations as a one-off job, and recreate the long-running services only after migrations succeed:

```bash
git pull --ff-only
docker compose build app tools nginx
docker compose run --rm tools
docker compose up -d --remove-orphans postgres app nginx certbot
docker compose ps
```

The `tools` container defaults to `npm run db:migrate:deploy`. It never runs `migrate dev`, seed, or reset.

## Create or update the super admin

Supply the credentials only to the one-off tools container. The password must be at least 12 characters:

```bash
read -r -p "Super admin email: " SUPER_ADMIN_EMAIL
read -r -s -p "Super admin password: " SUPER_ADMIN_PASSWORD
printf '\n'
export SUPER_ADMIN_EMAIL SUPER_ADMIN_PASSWORD
docker compose run --rm -e SUPER_ADMIN_EMAIL -e SUPER_ADMIN_PASSWORD tools npm run db:super-admin
unset SUPER_ADMIN_EMAIL SUPER_ADMIN_PASSWORD
```

## Certificate renewal

The long-running `certbot` container checks for renewal twice per day. Nginx checks the shared certificate volume and reloads its configuration every six hours, so renewed certificates are picked up automatically.

Test the renewal flow without requesting a live certificate:

```bash
docker compose run --rm --entrypoint certbot certbot renew --dry-run
```

## Persistent data

The named volumes are:

- `postgres_data` for PostgreSQL data
- `certbot_data` for certificates and renewal configuration
- `certbot_www` for ACME webroot challenges

`docker compose down` keeps these volumes. Do not use `docker compose down --volumes` in production.
