# KrishiHaat Product Requirements

Assignment 10 (CAT_0008) · Farm-to-Home Harvest Pre-Order Platform · 60 marks (Main 50 + Challenge 10)

## Problem
Bangladeshi farmers sell through 3–4 middlemen and receive low prices; city buyers pay more for produce they cannot trace. KrishiHaat lets verified farmer groups publish an upcoming harvest; buyers pre-order kilograms and pay online before picking.

## Stakeholders
| Role | Owns | Key actions |
|---|---|---|
| User (buyer) | own orders/payments | browse open batches, pre-order N kg, pay with SSLCommerz, track orders, payment history, AI assistant |
| Operator (farmer group) | own batches + their orders | register (unverified) → admin verifies → create/edit batches, move Open → Dispatched → Delivered, cancel failed harvest |
| Admin | platform | crop CRUD (master data), verify operators, manage users, monitor all batches/transactions, analytics |

## Core flow
1. Register as user/operator (operator `isVerified: false`; admin cannot be chosen).
2. Admin creates crops (master data).
3. Admin verifies operator. Only verified operators create batches.
4. Verified operator creates a batch: crop, title, district, harvest date, total kg, price/kg, minimum order, delivery charge. Saved `open`, `availableKg = totalKg`.
5. Buyer pre-orders from an open batch whose harvest date has not passed. Server checks whole-kg quantity (≥ minOrderKg, ≤ availableKg), calculates `totalAmount = quantityKg × pricePerKg + deliveryCharge`, saves order `pending`/`unpaid` with unique `tranId`, starts SSLCommerz.
6. Validated payment → order `confirmed`/`paid`, payment record saved, `availableKg` decremented atomically. Fail/cancel → order `failed`.
7. Operator moves batch open → dispatched → delivered; orders follow. Cancelling an open batch makes confirmed orders `cancelled` + `refund_pending`.

## Data (5 collections)
`users` (BetterAuth-owned + app fields), `crops`, `batches`, `orders`, `payments`. See `docs/database/collections.md` for fields/indexes and `docs/domain/business-rules.md` for rules.

## Pages
Public: `/`, `/batches`, `/batches/[id]`, `/about`, `/login`, `/register`, `/payment/success|fail|cancel` (canonical `/payments/*`).
User: `/dashboard/user`, `/dashboard/user/orders`, `/dashboard/user/payments`.
Operator: `/dashboard/operator`, `/dashboard/operator/add-batch`, `/dashboard/operator/my-batches`, `/dashboard/operator/my-batches/[id]`.
Admin: `/dashboard/admin`, `/dashboard/admin/crops`, `/dashboard/admin/users`, `/dashboard/admin/batches`, `/dashboard/admin/transactions`.
Shared: `/dashboard/profile`, `/dashboard/assistant`. Unknown routes → custom 404.

## Cross-cutting requirements
- BetterAuth (MongoDB adapter, JWT). Server verifies Bearer JWT (JWKS) and reads current role/isVerified from DB. Role middlewares: 401 no/invalid token, 403 wrong role; batch writes need verified operator.
- Server modular pattern: `modules/crop|batch|order|payment|user|ai`, each routes/controller/service/model/validation (ai has no model).
- SSLCommerz sandbox on server; Gemini key server-only in `modules/ai`; secrets only via env.
- Aggregation stats (`$match/$group/$sum`) for user/operator/admin overviews; admin chart from revenue-by-category aggregation.
- Toasts for auth/CRUD/status/payment feedback; confirmation modals before delete/cancel; loading skeletons; friendly empty states.
- Seed data for examination: 8+ crops, 2 verified operators, 10+ batches across open/sold-out/dispatched/delivered/cancelled, paid orders (see `src/scripts/seed.ts`).

## Challenge requirements
1. Server-side search/filter (title/crop, category, district)/sort on `/batches`, values in URL.
2. Token verification + role middlewares (`verifyToken/verifyUser/verifyOperator/verifyAdmin`).
3. Server pagination: 9 per page, Previous/Next + page numbers, page resets on filter change.
4. No overselling: atomic conditional `availableKg` decrement guarded by `$gte`; on failure order `cancelled`/`refund_pending`.

## Out of scope (later)
Production deployment, live SSLCommerz/Gemini billing tests, optional extras (reviews, invoice PDF, Bangla toggle, dark mode).
