# KrishiHaat Server Architecture Overview

## System Shape
KrishiHaat uses two deployables:
- `client/` (Next.js App Router): UI, BetterAuth auth routes/session, calls server APIs.
- `server/` (Express + TypeScript): business APIs, MongoDB data, payment validation, role/verification enforcement.

## Server Runtime
- Entry: `src/server.ts`
  - sets public DNS servers (local Atlas SRV lookup workaround)
  - connects MongoDB
  - starts Express app
- App: `src/app.ts`
  - security middleware (`helmet`, CORS allowlist, JSON limit)
  - rate limit on `/api`
  - `/health` endpoint
  - mounts API router at `/api`
  - centralized not-found + error middleware

## Routing
- Central router: `src/routes/index.ts`
- Feature modules: `src/modules/<feature>/`
  - `*.routes.ts` - HTTP routes
  - `*.controller.ts` - request parsing/response
  - `*.service.ts` - business logic/DB operations
  - `*.model.ts` - Mongoose schema/model
  - `*.validation.ts` - Zod input/query validation

Current modules:
- `crop` (catalog)
- `batch` (harvest listings)
- `order` (pre-orders)
- `payment` (SSLCommerz)
- `user` (admin user verification/list)

## Auth Flow
1. User signs in/registers on client via BetterAuth.
2. Client gets JWT (BetterAuth JWT plugin) and calls server with `Authorization: Bearer <token>`.
3. Server verifies token via JWKS (`config/jwt.ts`, issuer/audience from `CLIENT_URL`).
4. Server loads user from MongoDB and attaches DB-backed `role` + `isVerified` to request.
5. Role middleware allows/blocks route access.

## Core Business Flows
### Harvest pre-order
- Admin manages crops.
- Verified operator creates batch (crop, kg, price/kg, harvest date, district).
- Public user browses open batches and places order.
- Server calculates `totalAmount = quantityKg * unitPrice`.

### Payment (SSLCommerz)
- User initiates payment for own pending order (`POST /api/payments/init`).
- Server creates/reuses pending payment record and requests SSLCommerz session.
- Gateway calls back to server (`success/fail/cancel/ipn`).
- Server validates with SSLCommerz validation API.
- On valid success: mark payment valid and confirm order; decrement batch `availableKg` atomically (idempotent).

## Cross-Cutting Rules
- Validate input with Zod.
- Use `HttpError` + centralized error middleware.
- Do not expose gateway secrets/raw sensitive fields.
- No overselling: stock decrement only after validated payment and atomic guard.
- Keep secrets in env; server-only keys never go to client.

## Planned
- Gemini assistant module (`modules/assistant` or `modules/ai`) using `@google/genai`, server-side `GEMINI_API_KEY`, KrishiHaat support/chat endpoint.
