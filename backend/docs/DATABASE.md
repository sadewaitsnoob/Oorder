# Database compatibility contract

The API connects to the existing database named by `DB_NAME` (default `oorder`) and performs read-only metadata checks before listening. It does not run migrations or modify data. The live database structure was unavailable during implementation; compare this contract with the existing schema before deployment. Startup reports every missing table/column or required unique index.

## Required business columns

Column types should be compatible with the following logical values. Primary keys may be auto-increment integers except `guest_sessions.id`, which must accept a UUID string. Money should use `DECIMAL`, not floating-point SQL types. Status columns should accept the listed values.

| Table | Required columns |
|---|---|
| `menu` | `id`, `name`, `description`, `price`, `category`, `image_url`, `is_available` |
| `dining_tables` | `id`, `table_number`, `qr_token`, `is_active` |
| `guest_sessions` | `id`, `table_id`, `token_hash`, `expires_at` |
| `carts` | `id`, `guest_session_id`, `status` |
| `cart_items` | `id`, `cart_id`, `menu_id`, `quantity` |
| `orders` | `id`, `guest_session_id`, `status`, `payment_status`, `total_amount`, `payment_method`, `customer_name`, `notes`, `idempotency_key`, `tracking_token_hash`, `created_at` |
| `order_items` | `id`, `order_id`, `menu_id`, `product_name`, `unit_price`, `quantity` |
| `payments` | `id`, `order_id`, `method`, `status`, `proof_path`, `rejection_reason`, `verified_by`, `verified_at` |
| `order_status_history` | `id`, `order_id`, `status`, nullable `changed_by`, `note`, `created_at` |
| `settings` | `id`, `theme`, `logo`, `updated_at` (single row with `id = 1`) |

`guest_sessions.token_hash`, `dining_tables.qr_token`, `orders.tracking_token_hash` hold 64-character SHA-256 hex strings, never raw bearer tokens. New table QR tokens are only returned once when created or rotated; rotate existing QR tokens using `PATCH /api/admin/tables/:id` with `{"rotateQr":true}`. Any current QR tokens stored in plaintext must be rotated before using this implementation.

The API expects these categories: `food`, `snack`, `drink`; order statuses: `pending_payment`, `confirmed`, `preparing`, `ready`, `completed`, `cancelled`; payment statuses: `unpaid`, `submitted`, `verified`, `rejected`; payment methods: `transfer`, `cash`. `carts.status` uses `active` and `checked_out`.

## Required indexes

- Unique `orders(guest_session_id, idempotency_key)` for race-safe checkout retries.
- Unique `orders(tracking_token_hash)`.
- Unique `dining_tables(qr_token)`.
- Recommended unique `payments(order_id)`, `cart_items(cart_id, menu_id)`, and indexes on foreign keys and guest-session expiry.

A ready-to-import schema and seed script (tables, indexes, demo menu items, and demo dining tables) lives at [../database/menu_makanan.sql](../database/menu_makanan.sql). Import it once through phpMyAdmin (Import tab) or `mysql -u root -p < database/menu_makanan.sql`. It creates the `oorder` database if needed and contains no admin password; create the admin afterwards with the bootstrap command above.

The first three unique indexes are verified during startup. Missing required indexes are reported and startup stops; no index is created automatically. Review existing duplicates and apply a reviewed, backup-protected schema migration separately if required.

## Better Auth tables

Better Auth uses the existing `user`, `session`, `account`, and `verification` tables with its default MySQL model/field names (camelCase):

- `user`: `id`, `name`, unique `email`, `emailVerified`, `createdAt`, `updatedAt`, plus `role`.
- `session`: `id`, `token`, `userId`, `expiresAt`, `createdAt`, `updatedAt`, `ipAddress`, `userAgent`.
- `account`: `id`, `userId`, `providerId`, `accountId`, nullable token/password fields (`accessToken`, `refreshToken`, `idToken`, `accessTokenExpiresAt`, `refreshTokenExpiresAt`, `scope`, `password`), `createdAt`, `updatedAt`.
- `verification`: `id`, `identifier`, `value`, `expiresAt`, `createdAt`, `updatedAt`.

Use the Better Auth MySQL schema for exact nullability and foreign-key definitions. The one-time admin script uses Better Auth's email/password API; it does not implement password hashing itself. Do not copy passwords into SQL or source files.
