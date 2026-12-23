# Oorder REST API

Base URL: `http://localhost:3000/api` (configure `BASE_URL`). Business endpoints use JSON and return `{ "success": true, "data": ... }`. Errors return `{ "success": false, "error": { "code": "...", "message": "..." } }`; validation errors may include `details`. Authentication endpoints are handled directly by Better Auth and use its response format.

Admin requests require the Better Auth session cookie from the login response. Send credentials/cookies from browser clients (`credentials: "include"`). In development HTTP cookies are not Secure; production cookies are HttpOnly, Secure, and SameSite=Lax. Allowed browser origins come from `FRONTEND_ORIGINS`.

## Customer endpoints

| Method and path | Request | Success |
|---|---|---|
| `GET /menu?category=food&search=rice&page=1&limit=50` | Optional filters; category `food`, `snack`, `drink`; limit max 100 | `200` with `items` and pagination; only available menu items |
| `GET /menu/:id` | Numeric menu id | `200` menu item; `404` if missing/unavailable |
| `POST /guest/session` | `{"qrToken":"<table QR token>"}` | `201` `{guestSessionId,guestToken,expiresInHours,tableId}` |
| `GET /cart` | `Authorization: Bearer <guestToken>` | `200` `{id,items,subtotal}` |
| `POST /cart/items` | Guest token; `{"menuId":1,"quantity":2}` | `201` item confirmation |
| `PATCH /cart/items/:id` | Guest token; `{"quantity":3}` | `200` `{"updated":true}` |
| `DELETE /cart/items/:id` | Guest token | `204` |
| `POST /checkout` | Guest token; `{"customerName":"Optional","notes":"No ice","paymentMethod":"transfer","idempotencyKey":"<random UUID>"}` | `201` first order; `200` same idempotent retry |
| `GET /orders/:trackingToken` | High-entropy tracking token from checkout | `200` order, snapshot items, current payment/order status, and history |
| `POST /payments/proof` | multipart fields `trackingToken`, `proof` file | `201` `{"submitted":true}` |

Guest token can also be sent as `X-Guest-Token`. A new guest session creates an independent cart for that customer, even when table IDs match. Guest sessions expire according to `GUEST_SESSION_HOURS`. The cart can only be accessed with its own guest token.

Payment proof accepts one `.jpg`, `.jpeg`, `.png`, or `.pdf`, whose MIME type and file signature must match; default max size is 5 MiB (`MAX_UPLOAD_BYTES`). Proof files are stored outside MySQL and are not exposed as static files. Transfer proof can be resubmitted after rejection.

## Public settings endpoint

`GET /api/settings` returns `{ "theme": "emerald", "logo": "<data URL or null>" }` directly (without the `{ success, data }` wrapper) so the Next.js server-side brand loader can read it as-is. Supported themes are `emerald`, `blue`, `violet`, `amber`, `rose`, and `slate`.

## Better Auth session endpoints

Better Auth is mounted at `/api/auth`:

- `POST /api/auth/sign-in/email` body `{"email":"admin@example.com","password":"..."}` — admin login (Better Auth sets its session cookie).
- `POST /api/auth/sign-out` — logout and invalidate the session.
- `GET /api/auth/get-session` — return the current session or `null`.

Public sign-up is disabled. Create the initial admin using `npm run admin:create`; the password is supplied only through temporary `BOOTSTRAP_ADMIN_PASSWORD`. Authorization uses the role on the validated Better Auth user/session, not request JSON or headers.

## Admin endpoints

All paths below are under `/api/admin` and require `role=admin`.

| Method and path | Request | Success |
|---|---|---|
| `GET /dashboard` | — | `200` order count, completed revenue, pending payments, available menu count |
| `GET /orders?page=1&limit=20` | Optional pagination | `200` order summaries and pagination |
| `GET /orders/:id` | Numeric order id | `200` order, items, payment, and status history |
| `PATCH /orders/:id/status` | `{"status":"preparing","note":"Optional"}` | `200` `{"updated":true}`; invalid transitions return `409` |
| `GET /menu?page=1&limit=50` | Optional pagination | `200` all menu items, including unavailable |
| `POST /menu` | `{"name":"Nasi","description":"...","price":25000,"category":"food","imageUrl":null,"isAvailable":true}` | `201` new id |
| `PATCH /menu/:id` | Any non-empty subset of menu fields above | `200` `{"updated":true}` |
| `DELETE /menu/:id` | Numeric id | `204`; soft-disables item |
| `GET /payments` | — | `200` payment rows |
| `GET /payments/:id/proof` | Numeric payment id | Download proof file (admin only) |
| `PATCH /payments/:id/verify` | Empty JSON body | `200` `{"verified":true}`; verifies submitted transfers or received cash |
| `PATCH /payments/:id/reject` | `{"reason":"Image unreadable"}` | `200` `{"rejected":true}`; transfer only |
| `GET /tables` | — | `200` table list; QR secrets are never listed |
| `POST /tables` | `{"tableNumber":"A1","isActive":true}` | `201` `{id,qrToken}`; retain token to encode QR |
| `PATCH /tables/:id` | `{"tableNumber":"A2"}`, `{"isActive":false}`, or `{"rotateQr":true}` | `200`; rotated token is returned once |
| `DELETE /tables/:id` | Numeric id | `204`; soft-disables table |
| `GET /analytics?range=today\|7d\|30d\|90d` | Optional range, default `30d` | `200` analytics report (see below) |
| `PUT /settings/theme` | `{"theme":"blue"}` | `200` `{"theme":"blue"}`; also mounted at `/api/settings/theme` outside `/api/admin` |
| `PUT /settings/logo` | `{"logo":"data:image/png;base64,..."}` | `200` `{"logo":"..."}`; PNG/JPEG/WebP/GIF data URL, max ~950 KB in length |
| `DELETE /settings/logo` | — | `200` `{"logo":null}` |

Settings admin routes are actually mounted at `/api/settings/theme`, `/api/settings/logo` (PUT and DELETE) and require the admin session; `GET /api/settings` is public. JSON body limit is 2 MB so logo data URLs fit.

`GET /api/analytics` returns a report object directly (not wrapped in `{ success, data }`) shaped for the admin dashboard: `range`, `days`, `from`, `to`, `previousFrom`, `previousTo`, `generatedAt`, `kpis` (`revenue`, `orders`, `averageOrderValue`, `itemsSold` with `value`, `previous`, `change`), `series` (daily points), `hourly` (24 points), `statusBreakdown`, `categoryBreakdown`, `topItems`, `highlights`, and `recentOrders`. Revenue and order KPIs count orders with `payment_status = 'verified'` that are not cancelled; status breakdown and recent orders include every order created in the period.

Order transitions: `pending_payment -> confirmed|cancelled`, `confirmed -> preparing|cancelled`, `preparing -> ready|cancelled`, `ready -> completed`. A transfer order can only be confirmed after payment verification; cash orders are confirmed at checkout but must have cash receipt verified before completion. Every order status update is recorded in `order_status_history`.

## Example customer flow

```javascript
const base = "http://localhost:3000/api";
const sessionResponse = await fetch(`${base}/guest/session`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ qrToken })
});
const { data: session } = await sessionResponse.json();
const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${session.guestToken}`
};
await fetch(`${base}/cart/items`, {
  method: "POST", headers, body: JSON.stringify({ menuId: 1, quantity: 2 })
});
const orderResponse = await fetch(`${base}/checkout`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    paymentMethod: "transfer",
    idempotencyKey: crypto.randomUUID()
  })
});
const { data: order } = await orderResponse.json();
const tracking = await fetch(`${base}/orders/${order.trackingToken}`);
```

## HTTP status codes

`200` success, `201` created/submitted, `204` deleted, `400` invalid input, `401` missing/expired authentication, `403` forbidden, `404` missing resource, `409` business conflict/state transition/idempotency conflict, `413` file too large, `500` unexpected server failure.
