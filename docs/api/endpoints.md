# KrishiHaat API Endpoints

Base URL (local): `http://localhost:5000` · Production: `https://krishihaat.onrender.com`
API prefix: `/api`
Health: `GET /health`

## Auth
Authentication is handled by BetterAuth on the client (`/api/auth/*` in Next.js).
Server expects:
- `Authorization: Bearer <jwt>` for protected routes.
- Server verifies JWT via client JWKS and reads current `role`/`isVerified` from DB.

## Roles
- `user`: buyer (can create/list own orders and payments).
- `operator`: farmer group (must be verified for batch create/update/status/delete).
- `admin`: platform admin (crop management, all batches, users, payments).

## Crops (`/api/crops`)
| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/crops` | Public | List active crops |
| GET | `/api/crops/admin` | Admin | List all crops |
| GET | `/api/crops/admin/:id` | Admin | Get crop by id (any status) |
| GET | `/api/crops/:id` | Public | Get active crop by id |
| POST | `/api/crops` | Admin | Create crop |
| PATCH | `/api/crops/:id` | Admin | Update crop |
| DELETE | `/api/crops/:id` | Admin | Delete crop (guarded by service rules) |

## Batches (`/api/batches`)
| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/batches` | Public | List open batches (`status=open`, `availableKg>0`) |
| GET | `/api/batches/mine` | Operator | List own batches |
| GET | `/api/batches/all` | Admin | List all batches |
| GET | `/api/batches/:id` | Public | Get open batch by id |
| POST | `/api/batches` | Verified operator | Create batch |
| PATCH | `/api/batches/:id` | Verified operator | Update own open batch |
| PATCH | `/api/batches/:id/status` | Verified operator | Change status (`dispatched`/`delivered`/`cancelled`) |
| DELETE | `/api/batches/:id` | Verified operator | Delete own batch (service guards) |

### Public batch query params (server-side Challenge 1 + 3)
- `search` (string, max 80): regex match over title, crop name, category, district, code and related text fields.
- `category`: `Fruit | Vegetable | Rice & Grain | Fish | Honey & Dairy | Spice`
- `district` (string)
- `cropId` (ObjectId)
- `status` (admin/operator scoped lists; public list is forced open)
- `sort`: `harvestDate` | `pricePerKg` | `createdAt` (default `harvestDate`)
- `order`: `asc` | `desc` (default `desc`)
- `page` (default 1), `limit` (default 9, max 50)
- Response includes `{ batches, total, page, limit, totalPages }` so pagination stays correct when filters change.

## Orders (`/api/orders`)
All order routes require auth token.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/orders` | User | Create pre-order (server calculates total) |
| GET | `/api/orders` | User | List own orders |
| GET | `/api/orders/my` | User | Alias of `GET /api/orders` (assignment path) |
| GET | `/api/orders/mine/:id` | User | Get own order by id |
| GET | `/api/orders/batch/:batchId` | Operator | List orders for own batch |
| GET | `/api/batches/:id/orders` | Operator | Same batch order list via batch module |

## Payments (`/api/payments`)
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/payments/success` | Public (gateway callback) | Handle SSLCommerz success callback |
| POST | `/api/payments/fail` | Public (gateway callback) | Handle SSLCommerz fail callback |
| POST | `/api/payments/cancel` | Public (gateway callback) | Handle SSLCommerz cancel callback |
| POST | `/api/payments/ipn` | Public (gateway callback) | Handle SSLCommerz IPN |
| POST | `/api/payments/init` | User | Init payment for own pending order |
| GET | `/api/payments/mine` | User | List own payments |
| GET | `/api/payments/my` | User | Alias of `GET /api/payments/mine` (assignment path) |
| GET | `/api/payments/all` | Admin | List all payments (safe fields only) |
| GET | `/api/admin/payments` | Admin | Alias of `GET /api/payments/all` (assignment path) |
| GET | `/api/admin/batches` | Admin | Alias of `GET /api/batches/all` (assignment path) |
| GET | `/api/admin/users` | Admin | Alias of `GET /api/users` (assignment path) |

## Users (`/api/users`) - Admin
| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/users` | Admin | List users (`role`, `isVerified`, `page`, `limit`) |
| PATCH | `/api/users/:id/verify` | Admin | Set `isVerified` true/false |

## Dashboard Stats (MongoDB aggregation)
| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/user/stats` | User | Own totals: orders, active orders, kg purchased, total spent |
| GET | `/api/operator/stats` | Operator | Own batches, open batches, kg sold, valid-payment revenue |
| GET | `/api/admin/stats` | Admin | Platform users/operators (incl. pending verification), batches, revenue, revenue by crop category |

## Assistant (`/api/ai`, alias `/api/assistant`) - Signed-in
Gemini-powered KrishiHaat help assistant (`modules/ai`). API key is server-only (`GEMINI_API_KEY`); client never sees it.
Intent-based DB context (see `modules/ai/data-intent.ts`): open batches, crops,
caller's latest order/payment (buyer), caller's batch orders (operator),
latest system payment (admin), plus approved FAQ policy answers (`faq.ts`).

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/ai` | Any signed-in role | Ask a question; returns `{ reply, interactionId }` |
| POST | `/api/assistant` | Any signed-in role | Alias of `/api/ai` (kept for the dashboard page) |

Request body:
- `message` string (required, max 2000 chars)
- `previousInteractionId` string (optional; pass the previous response `interactionId` to continue the conversation with server-side state)

Notes:
- Identity/role come from the verified Bearer token (DB-backed), never the body.
- If `GEMINI_API_KEY` is not configured on the server, returns `503`.
- Upstream Gemini failures return `502`.

## Response / Error
- Success responses use `{ success: true, ... }`.
- Errors are handled by centralized middleware (`HttpError` + error middleware).
- Protected routes return 401/403 for missing/invalid token or role mismatch.
