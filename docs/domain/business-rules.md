# KrishiHaat Domain / Business Rules

## Roles
- `user`: buyer. Can browse open batches, place pre-orders, pay for own orders, view own orders/payments.
- `operator`: farmer group. Can create/manage own batches and view orders for own batches. Must be `isVerified=true` for batch create/update/status/delete.
- `admin`: platform admin. Can manage crops, view all batches, list users, verify/unverify operators, view all payments.

## Auth / Access Rules
- Client auth is handled by BetterAuth (Next.js). Server does not own password/session storage.
- Protected server routes require `Authorization: Bearer <jwt>`.
- Server verifies JWT via client JWKS (`BETTER_AUTH_URL` issuer context).
- Server loads current user from DB and uses DB `role` + `isVerified` (not token-only trust for role state).
- Unverified operator is blocked from batch write operations.

## Crop Rules
- Public users see active crops only.
- Admin can list/manage all crops.
- Crop is referenced by batches (`cropId`).

## Batch Rules
- Public listing shows only open, available batches (`status=open`, `availableKg>0`).
- Batch belongs to an operator (`operatorEmail`/name).
- Batch has `totalKg`, `availableKg`, `pricePerKg`, `harvestDate`, district/location.
- Operator can manage only own batches.
- Status transitions are controlled by service (e.g. open -> dispatched/delivered/cancelled as allowed).
- Batch edits/deletes must respect sold/reserved/order safety guards in service.

## Order Rules
- Buyer submits quantity for a batch; server validates batch availability.
- `unitPrice` is snapshotted from batch at order time.
- `totalAmount` is calculated on server (`quantityKg * unitPrice`), never trusted from client.
- Orders start as pending payment flow (status/paymentStatus controlled by service).
- Operator can view orders for batches they own.

## Payment Rules (SSLCommerz)
- Payment init is server-side and tied to an order.
- Callback endpoints (`success/fail/cancel/ipn`) are public but must be validated server-side with SSLCommerz validation API.
- Only validated successful payment can mark order/payment paid.
- Stock decrement happens with atomic MongoDB update (`availableKg` guard) after valid payment to prevent overselling.
- Payment handling must be idempotent (repeated callbacks/IPN should not double-decrement stock or double-confirm).
- Raw gateway response/secrets must not be exposed in admin/public API responses.

## Data Safety / API Behavior
- Validate request ids/body/query with Zod.
- Use centralized HTTP errors and middleware.
- Return safe fields only for admin user/payment listings.
- Keep API responses consistent (`success`, data/items/pagination where applicable).
