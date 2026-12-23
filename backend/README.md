# Oorder Backend

REST API backend for Oorder self-ordering, built with Node.js, Express, TypeScript, MySQL 8 (`mysql2/promise`), and Better Auth. Business data uses parameterized raw SQL; Better Auth owns admin password hashing and session lifecycle.

## Requirements

- Node.js 20+
- MySQL 8 / MariaDB with the `oorder` database imported from [`../database/menu_makanan.sql`](../database/menu_makanan.sql)
- An admin account created with the one-time bootstrap command below

## Install and configure

```powershell
npm install
Copy-Item .env.example .env
```

Set the database connection, a unique `AUTH_SECRET` of at least 32 characters, `BASE_URL`, trusted frontend origins, and `ADMIN_EMAIL` in `.env`. Never commit `.env`. Uploads are written to `uploads/payment-proofs` and should be backed up and served only through the authenticated admin proof endpoint.

Before starting the API, read [docs/DATABASE.md](docs/DATABASE.md). Startup checks connectivity and the exact required tables, columns, and unique indexes. It never creates, alters, truncates, or resets database objects. Since the workspace did not include database access credentials or a schema dump, the live schema could not be inspected here; an incompatible schema stops startup with the missing fields/indexes listed.

## Admin bootstrap and run

Set `BOOTSTRAP_ADMIN_PASSWORD` temporarily to a unique password of at least 12 characters, then run:

```powershell
npm run admin:create
Remove-Item Env:BOOTSTRAP_ADMIN_PASSWORD
npm run dev
```

The bootstrap process calls Better Auth to hash/store the password, then grants the configured admin email its database role. Public sign-up is disabled in the running API. The admin role is checked from Better Auth's database-backed session; request-supplied roles are ignored. For production use `npm run build` then `npm start`, HTTPS, a restricted `FRONTEND_ORIGINS`, and a non-public upload directory.

## Verify

```powershell
npm run build
npm test
```

The automated tests cover order lifecycle rules and idempotent tracking-token derivation. Database-backed endpoint, transaction, guest-isolation, Better Auth login, and payment-upload integration tests require a reachable MySQL instance matching the documented schema; they could not be run without credentials/schema access.

## Integration quick start

1. Admin logs in through Better Auth at `POST /api/auth/sign-in/email`.
2. Admin creates a dining table; the response contains its QR token once. Encode a URL such as `https://frontend.example/order?qr=<qrToken>` in the QR (the seeded demos use `/order?qr=MEJA-A1-DEMO-TOKEN-2026` and `/order?qr=MEJA-A2-DEMO-TOKEN-2026`).
3. Customer posts that token to `POST /api/guest/session` and sends the returned guest token as `Authorization: Bearer <guestToken>` for cart and checkout requests.
4. Customer reads menu, adds items, and checks out with a fresh UUID as `idempotencyKey`. Keep the returned `trackingToken` to poll the order and upload transfer proof if required.
5. Cash orders are confirmed immediately and collected in person. Admin verifies cash receipt through the payment verify endpoint before marking the order completed. Transfer orders remain pending until proof is submitted and verified.

API details, data shapes, status codes, and examples are in [docs/API.md](docs/API.md).
