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
- Admin can list/manage all crops (create, edit, activate/deactivate, delete).
- Crop is referenced by batches (`cropId`); a crop used by any batch cannot be deleted — admin can only deactivate it.
- Only verified operators can create batches, and only from active crops.

## Batch Rules
- Public listing shows only open, available batches (`status=open`, `availableKg>0`).
- Batch belongs to an operator (`operatorEmail`/name).
- Batch has `totalKg`, `availableKg`, `pricePerKg`, `harvestDate`, district/location.
- Operator can manage only own batches.
- Status transitions: `open -> dispatched -> delivered`, or `open -> cancelled`. `delivered` and `cancelled` are final.
- When a batch is dispatched/delivered/cancelled, its confirmed orders follow the same status. A cancelled open batch makes its paid orders `cancelled` with `paymentStatus: refund_pending`.
- Operator can edit a batch only while it is `open`, and `totalKg` cannot go below kg already sold.
- A batch can be deleted only if it has no confirmed orders.
- A batch with `availableKg = 0` shows Sold Out and cannot be ordered.

## Order Rules
- Buyer can order only from a batch that is `open` and whose `harvestDate` has not passed.
- `quantityKg` must be a whole number, at least the batch `minOrderKg`, and not more than `availableKg` (checked on client and again on server).
- `pricePerKg` and `deliveryCharge` are snapshotted from the batch at order time.
- `totalAmount` is calculated on server (`quantityKg * pricePerKg + deliveryCharge`), never trusted from client.
- Orders start as `pending` / `unpaid` with a unique `tranId`.
- Buyer sees only own orders; operator sees only orders of own batches. Server filters by the token email (`req.user.email`), never by email from URL/body.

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
