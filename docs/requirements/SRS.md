# KrishiHaat — Software Requirements Specification (short)

Assignment 10 · Category 0008 · Farm-to-Home Harvest Pre-Order Platform.
Total marks 60 (Main 50 + Challenge 10).

## 1. Purpose
Verified farmer groups (operators) publish an upcoming harvest batch before it
is picked. City buyers pre-order kilograms and pay online (SSLCommerz sandbox).
Farmers get paid before harvest and know real demand; buyers get traceable
produce at a fair price without middlemen.

## 2. Actors
| Role | Owns | Key actions |
|---|---|---|
| `user` (buyer) | own orders/payments | browse open batches, pre-order kg, pay, track orders, payment history, AI assistant |
| `operator` (farmer group) | own batches/orders | get admin-verified, create/edit batches, move batch status, cancel failed batch |
| `admin` | crops, users, whole platform | crop CRUD, verify/unverify operators, all batches/transactions, analytics |

## 3. Functional requirements
### Auth
- Register as `user` or `operator` (BetterAuth). Operator needs `farmName`.
  Server forces any other role value (e.g. `admin`) to `user`.
- Password: min 6 chars, at least one uppercase and one lowercase.
- Email/password login + Google login (Google users default to `user`).
- Unverified operator can log in but sees a verification banner and cannot
  create batches until admin verifies (`isVerified: true`).

### Crops (admin master data)
- Full CRUD by admin. Categories: Fruit, Vegetable, Rice & Grain, Fish,
  Honey & Dairy, Spice. Fields: name (unique), category, image, season,
  description, `isActive`.
- A crop used by any batch cannot be deleted, only deactivated.
- Only active crops can be used for new batches.

### Batches (operator)
- Verified operator creates a batch from an active crop: district, future
  harvest date, total kg, price/kg, minimum order kg, flat delivery charge,
  title, description, image. Saved as `open` with `availableKg = totalKg`.
- Edit only while `open`; `totalKg` cannot go below kg already sold.
- Delete only if no confirmed orders.
- Status flow: `open -> dispatched -> delivered`, or `open -> cancelled`
  (confirmed orders follow; cancelled paid orders become `refund_pending`).

### Pre-orders (buyer)
- Order only from an `open` batch whose harvest date has not passed.
- `quantityKg` whole number, >= `minOrderKg`, <= `availableKg`.
- Total always calculated on server: `quantityKg * pricePerKg + deliveryCharge`.
- Order saved `pending`/`unpaid` with unique `tranId`, then SSLCommerz payment.

### Payments (SSLCommerz sandbox)
- Server init + server-side validation with `val_id` (amount + tranId match).
- Valid payment only: order `confirmed`/`paid`, VALID payment record saved,
  batch `availableKg` decremented atomically (never below 0, no overselling).
- If stock is gone at validation time: order `cancelled`/`refund_pending`,
  VALID record kept for refund, buyer sees a sold-out/refund message.
- Fail/cancel: order `failed`, FAILED/CANCELLED record saved.

### Dashboards & analytics (MongoDB aggregation)
- User: total orders, active orders, total kg, total spent; orders with
  status filter; payment history.
- Operator: total/open batches, kg sold, revenue (valid payments).
- Admin: users, operators (+ pending verification), batches, revenue,
  revenue by crop category (chart data).

### AI feature (Google Gemini, server-only key)
- Client calls `POST /api/assistant` on our server, never Gemini directly.
- System instruction keeps the assistant on KrishiHaat topics and forbids
  inventing live prices/status. Real DB context (open batches, crops) is
  sent with the prompt where relevant. Multi-turn via `previous_interaction_id`.
- UI has loading and friendly error states (incl. quota/503).

## 4. Non-functional requirements
- Modular server: `modules/{crop,batch,order,payment,user,assistant}`, each
  with model/route/controller/service/validation.
- Role middlewares: `verifyToken`, `verifyUser`, `verifyOperator`,
  `verifyAdmin` (+ verified-operator guard). 401 no/invalid token, 403 wrong role.
- Secrets only in env (`.env` / `.env.local`); Gemini key server-only.
- No reload errors on any route; logged-in user is not bounced to login.
- Production domains in BetterAuth trusted origins + server CORS; SSLCommerz
  callback URLs point at the deployed server, not localhost.
- Responsive UI; toasts (no browser alerts); confirmation before delete/cancel.
