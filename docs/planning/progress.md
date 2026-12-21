# KrishiHaat Server Progress

## Project
KrishiHaat is a farm-to-home harvest pre-order platform.
- Client: Next.js (App Router) in separate `client/` repo.
- Server: Express + TypeScript + MongoDB (Mongoose) in this repo.
- Auth: BetterAuth on client (MongoDB adapter + JWT plugin). Server verifies Bearer JWT via client JWKS and reads current `role`/`isVerified` from DB.
- Payment: SSLCommerz sandbox (server-side init + callback validation).
- AI: Gemini assistant module added (`@google/genai` v3, Interactions API, server-only key). Live test blocked until billing/quota setup is fixed.

## Completed
- [x] Express TypeScript base app, health route, env config, MongoDB connection.
- [x] Security baseline: helmet, CORS allowlist, JSON body limit, rate limit, centralized error handling.
- [x] Auth middleware: Bearer token verification (JWKS), DB-backed role/verification check, role guards.
- [x] Crop module: model/routes/controller/service/validation (admin manage, public active list).
- [x] Batch module: model/routes/controller/service/validation (operator create/manage own batches, public open listing/detail, admin all batches).
- [x] Order module: model/routes/controller/service/validation (server-calculated total, user orders, operator batch orders).
- [x] Payment module: model/routes/controller/service/validation (SSLCommerz init, callback/success/fail/cancel/ipn handling, validation, idempotent atomic stock decrement after valid payment).
- [x] User module: admin list users + verify/unverify operator.
- [x] Local DNS fix for MongoDB Atlas SRV lookup (`dns.setServers` in `server.ts`; client-side replaced by explicit resolver URI in client commit `725376c`, server-side replacement is in TASK_BREAKDOWN Phase 1).
- [x] Server structure aligned with mentor reference: `middleware/`, `lib/`, central `routes/index.ts`.
- [x] Server docs: architecture overview, API endpoints, DB collections, domain/business rules, planning.
- [x] Phase 0 docs restructure (PH railway pattern): updated collections/endpoints/business-rules to match current models; added `docs/requirements/SRS.md`, `REQUIREMENT_TRACEABILITY.md`, `docs/planning/TASK_BREAKDOWN.md`.
- [x] Assistant module: `POST /api/assistant` (auth required, zod validation, `previous_interaction_id` follow-ups, 503 when key missing / 502 on upstream failure).
- [x] Phase 1 server cleanup: kebab-case lib/middleware renames, explicit admin routes (no double-mount), server SRV resolver (`lib/mongo-uri.ts`), zod optional-field fixes, SSLCommerz `GatewayPageURL` case fix (init verified live: sandbox 200).
- [x] Phase 2 AI: `modules/assistant` -> `modules/ai` (`POST /api/ai` + `/api/assistant` alias), `faq.ts` + intent-scoped DB context (open batches/crops/my order/my payment/batch orders/latest payment). Live test answered from seeded DB data.
- [x] Seed script (`src/scripts/seed.ts`) run: 8 crops, 10 batches (all statuses), 14 orders, 14 payments.
- [x] READMEs written (client + server) with demo accounts, packages, env and deploy notes.

## In Progress / Next
- [ ] Deploy server (Render) + client (Vercel) with production env (owner login needed), then browser-complete a sandbox checkout.
- [ ] Set the owner's own SSLCommerz sandbox store in deployed env (local `.env` still holds placeholder values; test store `testbox`/`qwerty` verified locally).
- [ ] Browser-complete a sandbox checkout to visually confirm the success callback (init + validation code paths verified via API).

## Blockers
- Deployment needs the owner's Vercel/Render login (no CLI credentials in this environment).
- Production SSLCommerz store credentials must be supplied by the owner in the deployed env (local sandbox test store verified).

## Commit Discipline
- Use small, meaningful commits by topic (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).
- Verify build before commit.
- Do not batch unrelated changes into one commit.
