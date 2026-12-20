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

## In Progress / Next
- [ ] Phase 1 server naming cleanup (kebab-case lib/middleware, stats into module routes, SRV resolver in startup) — see TASK_BREAKDOWN.
- [ ] Live-test Gemini assistant after billing/quota setup is fixed.
- [ ] Add seed/demo data flow.
- [ ] End-to-end SSLCommerz sandbox test (credentials + reachable sandbox needed).
- [ ] Deploy server (Render) + client (Vercel) and verify callback URLs.

## Blockers
- SSLCommerz sandbox credentials/reachability not confirmed for end-to-end payment test.
- Gemini API key exists but billing/quota setup blocked (`OR_CCR_104` prepaid card issue reported earlier).

## Commit Discipline
- Use small, meaningful commits by topic (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).
- Verify build before commit.
- Do not batch unrelated changes into one commit.
