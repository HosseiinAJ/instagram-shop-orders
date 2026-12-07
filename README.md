# PagePilot

**A Persian-first order management panel for Instagram shops.** PagePilot helps shop owners record orders received through Instagram DMs, track payment and delivery, manage stock, and see how the store is performing.

![PagePilot homepage introducing the Instagram order workflow](docs/screenshots/homepage.webp)

Shop owners enter orders from their conversations, confirm payments, and update shipping and delivery as they fulfill each order. The interface uses a right-to-left layout, the local Peyda font, Jalali date controls, and prices in Iranian toman.

## Product tour

### Store dashboard

See sales and order activity, recent orders, and products that need attention.

![Persian store dashboard with sales metrics, recent orders, and stock alerts](docs/screenshots/dashboard.webp)

### Order management

Find and filter orders, then open an order to update its status or shipping details. The order form brings together customer details, products, quantities, and shipping costs.

| Order list | New order |
| --- | --- |
| ![Order list with search, filters, and status badges](docs/screenshots/orders.webp) | ![New order form with customer details, line items, and shipping costs](docs/screenshots/new-order.webp) |

### Inventory and reporting

Manage the catalog, monitor stock levels, and review sales over a selected period.

| Product catalog | Sales reports |
| --- | --- |
| ![Product catalog with stock levels, prices, and availability](docs/screenshots/inventory.webp) | ![Sales report with Jalali date filters, summary metrics, and an Excel export action](docs/screenshots/reports.webp) |

The screenshots were captured from a local instance using sample store data.

## Features

| Area | What you can do |
| --- | --- |
| Orders | Register DM orders, add products and shipping costs, and track orders from awaiting payment through preparation, shipment, and delivery. Record cancellations and tracking codes. |
| Customers | Look up customers by name or phone, reuse their saved details, and see their order history. |
| Products and inventory | Manage prices, availability, and low-stock thresholds. Inventory movements record stock deductions, restorations, and manual adjustments. Archived products stay in historical orders. |
| Customer communication | Copy messages for the current order status or share a revocable link where customers can view order details and print an invoice. |
| Reports | Filter sales by date, review order counts and average order value, and export up to 5,000 matching orders as an Excel workbook. Sales metrics use paid, preparing, shipped, and delivered orders. |
| Store settings | Manage store contact details, logo, Instagram handle, and card number for payment instructions. |
| Administration | Provision store-owner accounts and their stores, manage account access, and reset passwords. |

## Architecture

| Layer | Technology and responsibility |
| --- | --- |
| Application | Next.js App Router, React, and TypeScript. Server Components render most pages, Server Actions handle internal form submissions, and Route Handlers serve JSON endpoints and Excel exports. |
| Interface | Tailwind CSS, Lucide icons, and the locally hosted Peyda font. |
| Data | PostgreSQL 16 and Prisma 7 with the PostgreSQL driver adapter. The Prisma client runs on the server, and schema changes are tracked in versioned migrations. |
| Deployment | Docker Compose runs the app, PostgreSQL, Nginx, and Certbot. |

Store owners operate within their own store. Super admins manage owner accounts and stores through a dedicated admin area. The server derives store access from the authenticated session and scopes tenant-owned records to that store.

Passwords use scrypt hashing, and sessions use HTTP-only cookies with `SameSite=Lax` and the `Secure` flag in production. Login attempts are rate-limited. Password resets invalidate existing sessions.

The server calculates totals in integer toman and applies inventory changes in the same transaction as the relevant order changes. Stock is deducted when an order first enters a stock-consuming status, restored when it leaves that group, and adjusted by the quantity difference when an allocated order is edited.

## Run locally

Use Node.js 22.18 or newer in the 22.x LTS line, npm, and Docker with Compose v2. Run the following from the repository root.

```bash
cp .env.example .env
npm ci
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --wait postgres
npm run db:migrate:deploy
npm run db:generate
npm run db:health
npm run db:seed
npm run dev
```

Open [localhost:3000](http://localhost:3000). Sign in with the `DEMO_STORE_OWNER_EMAIL` and `DEMO_STORE_OWNER_PASSWORD` values from `.env` to explore sample customers, products, and orders. Use the `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` values to open the administration panel.

The development Compose override publishes PostgreSQL on the loopback interface. If you change `POSTGRES_PORT`, update `DATABASE_URL` to match. Keep `.env` local and supply production secrets through the deployment environment.

## Checks and tests

With the local PostgreSQL container running and the default local credentials and port from `.env.example`, create and migrate the test database once.

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec -T postgres \
  createdb -U instagram_shop instagram_shop_test
DATABASE_URL="postgresql://instagram_shop:instagram_shop_password@localhost:5432/instagram_shop_test?schema=public" \
  npm run db:migrate:deploy
```

Then run the checks from the repository root.

```bash
npm run check
npm exec -- next typegen
npm run typecheck
npm test
npm run build
```

The test runner derives a separate database name by appending `_test` to the local database name, or uses a separate database specified by `TEST_DATABASE_URL`. Migration and seed tests create disposable databases in the default local Compose container. The suite also covers authentication, tenant isolation, order pricing, stock transitions, and export safety.

## Database operations

| Task | Command |
| --- | --- |
| Develop a schema change locally | `npm run db:migrate:dev` |
| Apply committed migrations | `npm run db:migrate:deploy` |
| Check database connectivity | `npm run db:health` |
| Add sample records without deleting existing records | `npm run db:seed` |
| Provision a super admin from environment credentials | `npm run db:super-admin` |
| Browse records locally | `npm run db:studio` |
| Follow PostgreSQL logs | `docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f postgres` |
| Stop the local database | `docker compose -f docker-compose.yml -f docker-compose.dev.yml stop postgres` |

Back up the default local database or restore the dump into an empty local database.

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec -T postgres \
  pg_dump -U instagram_shop -d instagram_shop > backup.sql

docker compose -f docker-compose.yml -f docker-compose.dev.yml exec -T postgres \
  psql -U instagram_shop -d instagram_shop < backup.sql
```

To discard all data in the local development database and rebuild it from migrations and sample records, run `NODE_ENV=development npm run db:reset:local`. This permanently deletes data in the target database.

## Deployment

Use `npm run db:migrate:deploy` to apply committed migrations in staging and production. The production startup command, `npm run start:prod`, applies migrations, checks the database connection, and starts Next.js. The production Compose stack exposes HTTP and HTTPS through Nginx and keeps PostgreSQL on its internal network. See the [deployment guide](DEPLOYMENT.md) for environment configuration, administrator provisioning, and certificate setup.
