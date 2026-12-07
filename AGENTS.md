# Project Rules

## Product

- Build a simple MVP order management panel for Instagram shops.
- Keep the app Persian-first and RTL by default.
- Prefer clear operational workflows over marketing copy.
- The core product goal is:
  - register orders received from Instagram direct messages
  - manage customers
  - manage products and stock
  - track payment and delivery status
  - provide simple operational reports
- Do not turn the project into:
  - a full e-commerce platform
  - a CRM
  - an accounting system
  - an ERP
  - an Instagram automation platform
- Do not add complex features unless explicitly requested.
- Prefer shipping a reliable small feature over an incomplete advanced feature.
- Keep database and local development centered on Docker PostgreSQL and Prisma.

## Architecture

- Use Next.js App Router as a full-stack application.
- Frontend, Server Components, Server Actions, and Route Handlers may live in the same project.
- PostgreSQL must run separately through Docker.
- Prisma is server-only and must never be imported into Client Components.
- Browser code must never connect directly to PostgreSQL.
- Database credentials and private environment variables must never be exposed through `NEXT_PUBLIC_*`.
- Use Server Components by default.
- Use Client Components only when browser interaction, state, or effects are required.
- Keep business logic outside page components.
- Shared business rules should live in dedicated server-side modules.
- Avoid duplicating business logic between Server Actions and API routes.

## UI/UX

- Visual direction: attractive, minimal, warm, and operational.
- Use large rounded corners by default:
  - prefer `rounded-2xl` or larger
  - major glass panels may use `rounded-[2rem]` or `rounded-[2.5rem]`
  - pill actions may use `rounded-full`
- Backgrounds should stay simple and soft.
- Do not use grid patterns.
- Prefer broad warm gradients or soft blurred color washes.
- White should remain dominant in cards and boxes.
- Glass panels should use translucent white such as:
  - `bg-white/80`
  - `bg-white/85`
  - visible light borders
  - `backdrop-blur-2xl`
- Do not add shadows, including inset shadows, to main or nested glass boxes.
- Create separation using:
  - surface opacity
  - subtle tint
  - borders
  - backdrop blur
- Avoid excessive nested cards.
- Use the local Peyda font from `src/app/fonts/peyda` through `next/font/local`.
- Use semantic Tailwind color tokens from `tailwind.config.ts`.
- Do not add raw hex colors inside components.

### Current palette

- Background: `#f7f3ea`
- Foreground: `#16221b`
- Surface: `#ffffff`
- Surface Soft: `#f7f3ea`
- Primary: `#231b34`
- Primary Soft: `#ece6f5`
- Accent: `#c95767`
- Accent Soft: `#f8d9df`
- Border: `#ded5c4`
- Muted: `#6b766f`
- Success: `#1d7a52`
- Warning: `#a86c1d`
- Destructive: `#ba2d35`

### UI rules

- Use one icon system only: `lucide-react`.
- Icons must use a consistent stroke width.
- Add accessible labels when icons have meaning.
- Touch targets should be at least 44px tall.
- Use visible focus states.
- Maintain WCAG-friendly contrast.
- Do not remove focus indicators without replacing them with an accessible alternative.
- Avoid:
  - decorative clutter
  - emoji icons
  - unreadable gray-on-gray text
  - excessive gradients
  - inconsistent button styles
  - unnecessary animations
- Tables must remain usable on mobile.
- Prefer responsive card or horizontal-scroll patterns for narrow screens.
- All user-facing text must be Persian unless explicitly requested otherwise.
- Currency must be displayed consistently in تومان.
- Dates should use Persian/Jalali presentation where appropriate.

## Next.js

- Use the App Router.
- Use Server Components by default.
- Add Client Components only when interaction requires browser state or effects.
- Prefer Server Actions for internal form mutations.
- Use Route Handlers when a real JSON API is required.
- Do not create both Server Actions and API routes for the same workflow unless there is a clear reason.
- Keep route-specific loading and error states.
- Use `notFound()` for inaccessible or missing tenant-owned records when appropriate.
- Use `redirect()` only in server code.
- Use `next/font/local` for local fonts.
- Use `next/image` for meaningful images.
- Do not expose protected admin pages to indexing.
- Public marketing pages may use SEO metadata, sitemap, canonical URLs, and robots.
- Private dashboard routes should use `noindex`.
- Avoid adding SEO complexity to authenticated panel pages.

## Authentication

- Authentication must use secure server-side sessions.
- Session cookies must be:
  - `HttpOnly`
  - `SameSite=Lax`
  - `Secure` in production
- Passwords must always be hashed using a secure password hashing method.
- Never store plain-text passwords.
- Never log:
  - passwords
  - session tokens
  - password hashes
  - database credentials
- Deactivated users must not be able to log in.
- Password reset must invalidate existing sessions.
- Expired sessions must be cleaned up safely.
- Login must use rate limiting.
- Login errors must not reveal whether an email exists.
- Every protected page, Server Action, and Route Handler must verify authentication independently.
- Do not trust client-side route protection.

## Roles and access

- Supported roles:
  - `SUPER_ADMIN`
  - `STORE_OWNER`
- `SUPER_ADMIN` manages users and stores.
- `STORE_OWNER` manages only their own store.
- Store owners must never access super admin pages or APIs.
- Super admin access must always be explicit.
- Do not infer super admin access from email address alone.
- Do not allow deletion or deactivation of the last active super admin.
- Do not expose user password hashes or session data in API responses.

## Multi-tenancy

- The application is multi-tenant.
- Every tenant-owned record must belong to a store.
- Tenant-owned models include:
  - Customer
  - Product
  - Order
  - OrderItem
  - InventoryMovement
  - reports
  - settings
- Never accept `storeId` from the client.
- Derive `storeId` only from the authenticated session.
- Every read, create, update, and delete operation must be scoped to the authenticated store.
- Queries by ID must also include `storeId`.
- A store must never access another store's:
  - customers
  - products
  - orders
  - order items
  - reports
  - settings
- Never connect an order to a customer or product from another store.
- Prefer shared authorization helpers instead of repeated inline checks.
- Add integration tests using at least two stores.
- Tenant isolation is a security requirement, not an optional feature.

## Prisma

- Prisma 7 config lives in `prisma.config.ts`.
- Keep datasource connection URLs out of `schema.prisma`.
- Generate Prisma Client into `src/generated/prisma`.
- Use `@prisma/adapter-pg` for PostgreSQL Prisma Client setup.
- Prisma must only be initialized in server-only modules.
- Use one shared Prisma client instance.
- Do not create a new Prisma client per request.
- Avoid Prisma imports inside:
  - Client Components
  - browser utilities
  - shared files imported by client code
- Use explicit relations and foreign keys.
- Add indexes for commonly queried fields such as:
  - `storeId`
  - `createdAt`
  - `status`
  - `phone`
  - `email`
- Prefer composite indexes for common tenant queries such as:
  - `storeId + createdAt`
  - `storeId + status`
  - `storeId + phone`
- Use composite unique constraints where tenant-specific uniqueness is required.
- Avoid unbounded `findMany()` calls.
- Use pagination for growing lists.
- Avoid N+1 queries.
- Use `select` when full records are unnecessary.
- Use transactions for multi-step writes.

## Database transactions

- Use a transaction when one business operation modifies multiple related records.
- Transactions are required for:
  - creating an order and its items
  - updating an order and its items
  - creating or updating a customer during order registration
  - stock deduction
  - stock restoration
  - inventory adjustments
  - password reset and session invalidation
  - creating a store and its owner
- A failed transaction must not leave partial data.
- Do not perform critical related writes before the transaction starts.
- Keep transactions short and deterministic.

## Financial rules

- Never trust financial totals sent by the client.
- The server must calculate:
  - item total = quantity × unit price
  - order subtotal = sum of item totals
  - order total = subtotal + shipping cost
- Reject:
  - negative quantity
  - zero quantity where invalid
  - negative price
  - negative shipping cost
  - invalid numeric values
  - empty orders
- Use one shared server-side calculation function.
- API routes and Server Actions must use the same calculation logic.
- Do not use floating-point arithmetic for money.
- Store money as integer تومان values unless explicitly changed.
- Currency unit must be consistent across:
  - database
  - UI
  - reports
  - exports
  - messages
- Reports must only use valid sales statuses.
- Canceled and unpaid orders must not be counted as completed sales.
- Add tests for financial calculations.

## Inventory

- Product stock must be an integer.
- Stock must never become negative.
- Inventory changes must happen only on the server.
- Inventory operations must use transactions.
- Do not deduct inventory more than once for the same order.
- Define one clear stock-consuming state transition.
- Current intended behavior:
  - deduct stock when an order first enters a stock-consuming status
  - do not deduct again on later statuses
  - restore stock when a stock-consuming order is canceled or reverted
- Editing order quantities after stock deduction must apply only the difference.
- Reject orders with insufficient stock.
- Inactive products must not be selectable for new orders.
- Out-of-stock products must be disabled in order forms.
- Manual stock adjustments must be recorded.
- Prefer an `InventoryMovement` history model for:
  - order deduction
  - order restoration
  - manual increase
  - manual decrease
- Never edit stock silently without recording the reason.
- Do not add:
  - warehouses
  - product variants
  - suppliers
  - advanced procurement
    unless explicitly requested.

## Migrations

- Every Prisma schema change must include a migration.
- Do not edit an already-applied migration.
- Do not use `prisma db push` as a replacement for migrations.
- Local development may use:
  - `prisma migrate dev`
- Production deployment must use:
  - `prisma migrate deploy`
- Review generated SQL before applying destructive migrations.
- Destructive schema changes require:
  - a data migration plan
  - backup confirmation
  - explicit approval
- Do not reset the database unless the user explicitly requests it.
- Keep migration names clear and descriptive.

## Seed

- Seed scripts are local-development tools.
- Seed scripts must never contain production credentials.
- Super admin seed credentials must come from environment variables:
  - `SUPER_ADMIN_EMAIL`
  - `SUPER_ADMIN_PASSWORD`
- Never hardcode real credentials.
- Seed must not delete all production data.
- Any destructive seed behavior must be guarded by a local-only environment check.
- Seed must be idempotent where practical.
- Use upsert for stable development accounts and stores.
- Add clear warnings to destructive reset scripts.

## Docker and PostgreSQL

- PostgreSQL must run through Docker Compose in local development.
- Docker Compose must include:
  - persistent volume
  - healthcheck
  - explicit database name
  - explicit local credentials
  - stable port mapping
- Database credentials in Docker Compose are local-only.
- Do not reuse local Docker credentials in production.
- `.env.example` must match the local Docker setup.
- `.env` must remain outside Git.
- Add clear commands for:
  - start database
  - stop database
  - inspect logs
  - run migrations
  - seed database
  - reset local database
  - backup
  - restore
- The app must wait for PostgreSQL health before database-dependent startup where applicable.
- Production Docker setup must not run `migrate dev`.
- Production startup must use `migrate deploy`.

## API and Server Actions

- Validate all external input on the server.
- Prefer a shared validation schema.
- Do not trust:
  - record IDs
  - store IDs
  - amounts
  - roles
  - status values
  - stock values
    from the client.
- Return consistent error shapes.
- User-facing errors should be clear and Persian.
- Do not leak:
  - SQL errors
  - stack traces
  - internal file paths
  - Prisma error details
- Use appropriate HTTP status codes.
- Mutations must verify authorization before database access.
- Avoid duplicated validation between API routes and Server Actions.
- Keep business logic inside shared server-side services.

## Validation

- Normalize phone numbers before storing or searching.
- Normalize emails before storing or comparing.
- Add maximum lengths for:
  - names
  - addresses
  - notes
  - URLs
  - tracking codes
- Reject oversized payloads.
- Validate enums strictly.
- Validate IDs before querying.
- Reject invalid date ranges.
- Validate pagination limits.
- Do not allow arbitrary unlimited page sizes.

## Reporting

- Reports must be scoped to the authenticated store.
- Report calculations must use a shared definition of valid sales statuses.
- Average order value must use the same filtered order set in both numerator and denominator.
- Canceled orders must not count as sales.
- Report date filters must be consistent.
- Excel exports must use the same filters as the UI.
- Protect Excel exports against formula injection.
- Large exports must have limits.

## Testing

- Add automated tests for critical business rules.
- Minimum required test coverage:
  - login
  - deactivated user login denial
  - session expiration
  - super admin authorization
  - store owner authorization
  - tenant isolation
  - order total calculation
  - order creation transaction
  - stock deduction
  - stock restoration
  - insufficient stock
  - prevention of double stock deduction
- Integration tests must use at least two stores.
- Tests must prove that store A cannot access store B data.
- Do not rely only on manual testing.
- Run tests after schema, auth, order, inventory, or tenant changes.

## Package Management

- Keep package versions pinned to exact versions.
- Commit `package-lock.json`.
- Do not use `latest` in `package.json`.
- Do not add dependencies when the same result can be achieved with existing packages.
- Remove unused dependencies.
- Explain why a new dependency is needed before adding it.
- Avoid large libraries for small utilities.

## Code Quality

- Use Biome for code style and linting.
- Run:
  - `npm run check`
  - `npm run typecheck`
  - tests
  - production build
    before considering a task complete.
- Use `npm run check:write` or `npm run format` for automatic cleanup.
- Do not add ESLint config or ESLint dependencies unless the project intentionally migrates away from Biome.
- Avoid:
  - `any`
  - non-null assertions
  - duplicated business logic
  - oversized components
  - silent error handling
  - deeply nested conditionals
- Prefer small focused functions.
- Keep server-only modules explicitly server-only.
- Remove unused code after refactors.
- Do not suppress lint errors without a clear reason.

## Codex behavior

- Read the relevant existing code before making changes.
- Preserve existing working behavior unless the task explicitly changes it.
- Do not rewrite unrelated files.
- Do not add features outside the requested scope.
- Before schema changes:
  - inspect current migrations
  - inspect seed behavior
  - inspect affected queries
- Before changing order logic:
  - inspect both Server Actions and API routes
  - avoid creating inconsistent duplicate behavior
- Before changing inventory:
  - document current stock transition rules
  - update tests
- Before changing auth:
  - inspect session creation, validation, cleanup, and route protection
- After changes, report:
  - changed files
  - migrations created
  - tests added
  - commands run
  - remaining risks
- If a requested change is unsafe or conflicts with these rules, stop and explain the issue before implementing it.