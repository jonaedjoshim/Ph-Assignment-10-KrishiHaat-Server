# KrishiHaat Database Collections

Database: MongoDB (Mongoose). Server models live in `src/modules/*/*.model.ts`.
The assignment's 5 own collections are `user` (BetterAuth-owned), `crops`,
`batches`, `orders`, `payments`. BetterAuth's auto-created
`session`/`account`/`verification` collections are not counted in the 5.

## `user` (BetterAuth-owned)
Source: `src/modules/user/user.model.ts` (`collection: "user"`, `strict: false`)

Fields used by app:
- `name` string (required)
- `email` string (required, unique)
- `image` string (optional)
- `role` enum: `user | operator | admin` (default `user`, only `user`/`operator` selectable at register)
- `phone`, `district`, `address`, `farmName` string (optional; `farmName` is operators only)
- `isVerified` boolean (default `false`; admin sets `true` for operators)
- timestamps

Notes:
- BetterAuth stores its own auth fields (e.g. `emailVerified`) plus sessions/accounts.
- Server reads role/verification from DB on each protected request.

## `crops`
Source: `src/modules/crop/crop.model.ts`

Fields:
- `name` string, required, unique, trim
- `nameBn` string, optional
- `category` enum: `Fruit | Vegetable | Rice & Grain | Fish | Honey & Dairy | Spice` (default `Vegetable`)
- `season`, `image`, `description` string, optional
- `isActive` boolean, default `true`
- timestamps

Indexes: `{ isActive: 1, name: 1 }`

## `batches`
Source: `src/modules/batch/batch.model.ts`

Fields:
- `cropId` ObjectId -> `Crop` (required, indexed)
- `cropName`, `category` string — snapshots copied from the crop at creation
- `title` string (required)
- `operatorEmail` string (required, lowercase), `operatorName`, `farmName` snapshots from session
- `code` string, required, unique, uppercase (generated)
- `totalKg` number (min 0.5), `availableKg` number (min 0, starts equal to `totalKg`)
- `pricePerKg` number (min 1), `minOrderKg` integer (min 1), `deliveryCharge` number (min 0)
- `harvestDate` Date (required)
- `district` string (required), `location`, `image`, `description` optional
- `status` enum: `open | dispatched | delivered | cancelled` (default `open`)
- timestamps

Indexes:
- `{ status: 1, harvestDate: -1 }`
- `{ operatorEmail: 1, status: 1 }`
- `{ cropId: 1, status: 1 }`

Invariant: a `pre("validate")` hook rejects `availableKg > totalKg`. Stock is
decremented only after a validated successful payment, via the atomic guarded
update in the payment service.

## `orders`
Source: `src/modules/order/order.model.ts`

Fields:
- `batchId` ObjectId -> `Batch` (required, indexed)
- Snapshots copied from the batch: `batchTitle`, `cropName`, `image`, `harvestDate`, `operatorEmail`, `farmName`
- `buyerEmail` string (required, lowercase), `buyerName`, `buyerPhone`, `deliveryDistrict`, `deliveryAddress`
- `tranId` string, required, unique
- `quantityKg` number (min 1), `pricePerKg` number (snapshot), `deliveryCharge` number (snapshot)
- `totalAmount` number — always server-calculated: `quantityKg * pricePerKg + deliveryCharge`
- `status` enum: `pending | confirmed | dispatched | delivered | failed | cancelled` (default `pending`)
- `paymentStatus` enum: `unpaid | pending | paid | failed | refund_pending | refunded` (default `unpaid`)
- `paymentId` ObjectId -> `Payment` (optional), `note` optional
- timestamps

Indexes:
- `{ buyerEmail: 1, createdAt: -1 }`
- `{ batchId: 1, status: 1 }`
- `{ paymentStatus: 1 }`

## `payments`
Source: `src/modules/payment/payment.model.ts`

Fields:
- `orderId` ObjectId -> `Order` (required, indexed), `batchId` ObjectId (optional, indexed)
- Snapshots for history/analytics: `buyerEmail`, `operatorEmail`, `cropName`, `cardType`
- `tranId` string, required, unique
- `valId`, `sessionKey` optional (valId only on validated payments)
- `amount` number (min 0), `currency` string default `BDT`
- `status` enum: `pending | processing | valid | failed | cancelled | refund_pending | refunded` (default `pending`)
- `gatewayResponse` mixed (raw gateway payload; never expose publicly)
- `paidAt` optional, timestamps

Indexes: `{ status: 1, createdAt: -1 }`, unique `tranId`, `orderId` indexed.

Security note: admin/public APIs return safe payment fields only; raw gateway
responses and secrets are never exposed.
