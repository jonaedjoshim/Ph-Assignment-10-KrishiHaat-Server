# KrishiHaat Server Progress

## Project
KrishiHaat is a farm-to-home harvest pre-order platform.
- Client: Next.js (App Router) in separate `client/` repo.
- Server: Express + TypeScript + MongoDB (Mongoose) in this repo.
- Auth: BetterAuth on client (MongoDB adapter + JWT plugin). Server verifies Bearer JWT via client JWKS and reads current `role`/`isVerified` from DB.
- Payment: SSLCommerz sandbox (server-side init + callback validation).
- AI: Gemini integration planned (server-side only). Billing/key setup currently blocked.

## Completed
- [x] Express TypeScript base app, health route, env config, MongoDB connection.
- [x] Security baseline: helmet, CORS allowlist, JSON body limit, rate limit, centralized error handling.
- [x] Auth middleware: Bearer token verification (JWKS), DB-backed role/verification check, role guards.
- [x] Crop module: model/routes/controller/service/validation (admin manage, public active list).
- [x] Batch module: model/routes/controller/service/validation (operator create/manage own batches, public open listing/detail, admin all batches).
- [x] Order module: model/routes/controller/service/validation (server-calculated total, user orders, operator batch orders).
- [x] Payment module: model/routes/controller/service/validation (SSLCommerz init, callback/success/fail/cancel/ipn handling, validation, idempotent atomic stock decrement after valid payment).
- [x] User module: admin list users + verify/unverify operator.
- [x] Local DNS fix for MongoDB Atlas SRV lookup (`dns.setServers`).

## In Progress / Next
- [ ] Align server structure/naming fully with mentor reference (small safe refactors).
- [ ] Add project docs (architecture, API, DB, domain rules, planning).
- [ ] Add Gemini AI assistant module (`@google/genai`, server-only key, doc-following).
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
