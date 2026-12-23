# KrishiHaat — Farm-to-Home Harvest Pre-Order Platform (Server)

Express + TypeScript + MongoDB (Mongoose) API for KrishiHaat: verified
farmer groups publish upcoming harvest batches, buyers pre-order kilograms
and pay with SSLCommerz (sandbox), admins manage crops and verification.
Dashboards stats come from MongoDB aggregation pipelines.

- **Client repo:** Ph-Assignment-10-KrishiHaat-Client (Next.js, Vercel)
- **Live URLs:** client https://krishihaat-mj.vercel.app · server https://krishihaat.onrender.com

## Architecture (modular pattern)

```
src/
  config/      env.ts (all secrets from env), db.ts, jwt.ts (JWKS verification)
  lib/         async-handler, http-error, strip-undefined, mongo-uri (SRV resolver)
  middleware/  require-role.ts (verifyToken/verifyUser/verifyOperator/verifyAdmin/
               verifyVerifiedOperator), error-handler.ts
  modules/
    crop/      model · routes · controller · service · validation
    batch/     model · routes · controller · service · validation
    order/     model · routes · controller · service · validation
    payment/   model · routes · controller · service · validation
    user/      model · routes · controller · service · validation (admin users + stats)
    ai/        routes · controller · service · validation · gemini.ts · faq.ts · data-intent.ts
  routes/      index.ts — central route registry + assignment-path aliases
  scripts/     seed.ts (demo data)
docs/          requirements (SRS, traceability), database, domain, api, planning
```

Full endpoint list with guards: [`docs/api/endpoints.md`](docs/api/endpoints.md).
Collections (the assignment's 5 own): `user` (BetterAuth-owned), `crops`,
`batches`, `orders`, `payments` — see [`docs/database/collections.md`](docs/database/collections.md).
Business rules (status flows, oversell guard, refund-pending): [`docs/domain/business-rules.md`](docs/domain/business-rules.md).

## How payment works

1. Buyer submits a pre-order → server validates kg rules, **calculates the
   total itself** (`quantityKg × pricePerKg + deliveryCharge`), saves the
   order `pending`/`unpaid` with a unique `tranId`, and creates a payment.
2. Server posts to SSLCommerz init and returns `GatewayPageURL`; browser redirects.
3. Success callback hits **this server** (`/api/payments/success`), which
   validates with SSLCommerz (`val_id`, store, amount, tran_id match).
   Only then: order `confirmed`/`paid`, VALID payment saved, and batch
   `availableKg` decremented with one atomic guarded update
   (`availableKg >= quantityKg`) — so the last kg can never be oversold.
   If stock is gone, the order becomes `cancelled`/`refund_pending` and the
   VALID record is kept for the refund.
4. Fail/cancel callbacks mark the order `failed` and save FAILED/CANCELLED records.
   Callbacks are idempotent (repeated posts never double-decrement).

Local sandbox: SSLCommerz test store `testbox` / `qwerty` works against
`sandbox.sslcommerz.com` — `.env.example` is pre-filled with it. **Never use
test credentials in production**; put your own store id/password in the
hosting provider's env. `success_url`/`fail_url`/`cancel_url`/`ipn_url` are
built from `SERVER_URL`, so set it to the deployed server origin.

## AI feature (Google Gemini)

`POST /api/ai` (alias `POST /api/assistant`), any signed-in role.
The Gemini key lives **only** in this server's env; the client calls our API.

- SDK: `@google/genai`, Interactions API (`interactions.create`), following
  the AI Studio JS getting-started doc. Model from `GEMINI_AI_MODEL`.
- Multi-turn: `previous_interaction_id` keeps server-side conversation state.
- Real data, scoped by intent (`data-intent.ts`): open batches, active crops,
  caller's latest order/payment (buyer), caller's batch orders (operator),
  latest system payment (admin). The model never queries MongoDB itself.
- Policy answers come from approved FAQ entries (`faq.ts`); the prompt
  forbids inventing prices, stock, statuses or policies beyond the verified
  context. Missing key → 503, upstream failure (e.g. quota) → 502 with a
  friendly client message.

## Auth boundary

Passwords/sessions live in BetterAuth on the Next.js client (same Atlas
database). This server verifies the Bearer JWT against the client's JWKS
(`CLIENT_URL` must equal the client's `BETTER_AUTH_URL`), then re-reads
role + `isVerified` from the `user` collection on every request.
401 = no/invalid token, 403 = wrong role (or unverified operator writing batches).

## Run locally

```bash
npm install
cp .env.example .env
npm run dev        # tsx watch, http://localhost:5000 (production: https://krishihaat.onrender.com)
npm run build      # tsc → dist/
npm start          # node dist/server.js
```

Environment: `PORT`, `NODE_ENV`, `CLIENT_URL`, `SERVER_URL`, `MONGODB_URI`,
`SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE=false`,
`GEMINI_API_KEY`, `GEMINI_AI_MODEL`.

### Seed demo data

```bash
npm run build
node dist/scripts/seed.js
# Seed complete: 8 crops, 10 batches, 14 orders, 14 payments
```

Idempotent: only seed-marked documents (crop names, `KH-SEED-*` batch codes,
`KHSEED*` tran ids) are replaced. Auth test accounts are created through the
client sign-up API, then roles/verification are set in the `user` collection
(client README lists the demo accounts and passwords).

## Packages

express, mongoose, zod, axios (SSLCommerz), @google/genai, jose (JWKS),
jsonwebtoken, cors, helmet, express-rate-limit, dotenv.
Dev: typescript, tsx.

## Deploy notes (Render)

Build command `npm install && npm run build`, start `npm start`.
Set production env (CLIENT_URL/SERVER_URL to the real domains — the
SSLCommerz callbacks and JWKS issuer depend on them), allow the client
origin in CORS (`CLIENT_URL` + localhost), and confirm `GET /health` = 200.
