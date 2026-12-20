# KrishiHaat Database Collections

Database: MongoDB (Mongoose). Server models live in `src/modules/*/*.model.ts`.

## `user` (BetterAuth-owned)
Source: `src/modules/user/user.model.ts` (`collection: "user"`, `strict: false`)

Purpose: auth identity + app profile/role fields.

Fields used by app:
- `name` string (required)
- `email` string (required, unique)
- `image` string (optional)
- `role` enum: `user | operator | admin` (default `user`)
- `phone`, `district`, `address`, `farmName` string (optional)
- `isVerified` boolean (default `false`, used for operator verification)
- `createdAt`, `updatedAt` timestamps

Notes:
- BetterAuth may store additional auth fields (`emailVerified`, sessions/accounts etc. managed by BetterAuth adapter).
- Server reads role/verification from DB on each protected request.

## `crops`
Source: `src/modules/crop/crop.model.ts`

Fields:
- `name` string, required, unique, trim
- `nameBn` string, optional
- `category` enum: `vegetable | fruit | grain | herb | other`
- `image` string, optional
- `description` string, optional
- `isActive` boolean, default `true`
- timestamps

Indexes:
- `{ isActive: 1, name: 1 }`

## `batches`
Source: `src/modules/batch/batch.model.ts`

Fields:
- `cropId` ObjectId -> `Crop` (required)
- `operatorEmail` string (required)
- `operatorName` string (optional)
- `code` string unique (generated)
- `totalKg` number > 0
- `availableKg` number >= 0
- `pricePerKg` number > 0
- `harvestDate` Date
- `district` string (required)
- `location`, `image`, `description` optional
- `status` enum: `open | dispatched | delivered | cancelled` (default `open`)
- timestamps

Indexes:
- `{ status: 1, harvestDate: -1 }`
- `{ operatorEmail: 1, createdAt: -1 }`
- `{ cropId: 1, status: 1 }`

Business rule:
- `availableKg` is decremented only after validated successful payment (atomic update path in payment service).

## `orders`
Source: `src/modules/order/order.model.ts`

Fields:
- `batchId` ObjectId -> `Batch` (required)
- `userEmail` string (required)
- `userName` string (optional)
- `quantityKg` number (min 0.5)
- `unitPrice` number > 0 (server snapshot)
- `totalAmount` number > 0 (server calculated: `quantityKg * unitPrice`)
- `status` enum: `pending | confirmed | cancelled`
- `paymentStatus` enum: `pending | paid | failed | refund_pending | refunded`
- `paymentId` ObjectId -> `Payment` (optional)
- `deliveryAddress`, `phone`, `note` optional
- timestamps

Indexes:
- `{ userEmail: 1, createdAt: -1 }`
- `{ batchId: 1, createdAt: -1 }`

## `payments`
Source: `src/modules/payment/payment.model.ts`

Fields:
- `orderId` ObjectId -> `Order` (required)
- `tranId` string required unique
- `valId`, `sessionKey` optional
- `amount` number >= 0
- `currency` string default `BDT`
- `status` enum: `pending | processing | valid | failed | cancelled | refund_pending | refunded`
- `gatewayResponse` mixed (raw gateway payload; never expose publicly)
- `paidAt` Date optional
- timestamps

Indexes:
- `{ status: 1, createdAt: -1 }`
- `tranId` unique
- `orderId` indexed

Security note:
- Admin list API returns safe payment fields only; gateway secrets/responses are not exposed.
