# Task Breakdown — Restructure + Completion Plan

Written following the Programming Hero railway project structure
(docs first, high-level folder structure, then small topic-wise commits).
Two repos stay separate (assignment submission needs client + server links);
each repo keeps its own `docs/`.

Commit rule: one topic = one commit per repo. Before every commit the user
gets a review note:

```text
Website e visually ki change hoise:
- ...
Code e ki ki change kora hoise:
- Client: ...
- Server: ...
Commit:
- Client: `<message>`
- Server: `<message>`
```

Commit only after the user replies `c`.

## Phase 0 — Docs foundation (done)
- [x] Update `docs/database/collections.md` to match current Mongoose models.
- [x] Update `docs/api/endpoints.md` (batch category/default limit 9, stats + alias paths).
- [x] Update `docs/domain/business-rules.md` (total formula, batch/crop guards).
- [x] Add `docs/requirements/SRS.md`.
- [x] Add `docs/requirements/REQUIREMENT_TRACEABILITY.md`.
- [x] Add this task breakdown; update `docs/planning/progress.md` (server + client).

## Phase 1 — Server naming/structure cleanup (done)
- [x] `lib/asyncHandler.ts` -> `lib/async-handler.ts`, `lib/httpError.ts` -> `lib/http-error.ts`, `lib/stripUndefined.ts` -> `strip-undefined.ts`.
- [x] `middleware/auth.middleware.ts` -> `middleware/require-role.ts`; `error.middleware.ts` -> `error-handler.ts`.
- [x] Routes cleanup: removed double-mount of user routes; `/api/admin/users*` defined explicitly in the central registry. Stats routes stay in the registry on purpose — they span modules and their assignment paths (`/api/user/stats`, `/api/operator/stats`, `/api/admin/stats`) must not move.
- [x] Server startup SRV fix: `src/lib/mongo-uri.ts` explicit-resolver URI (same pattern as client), no more `dns.setServers` in `server.ts`.
- [x] Bonus bug found while verifying: list/create zod schemas were missing `.optional()` on filter/body fields (500s on plain list calls and pre-orders) — fixed; also `isVerified` query coercion (`"false"` -> true) fixed.
- [x] Bonus bug found while testing payments: gateway checkout URL key is `GatewayPageURL`, code read lowercase `gatewaypageurl` — fixed.

## Phase 2 — AI module to PH chat pattern (done)
- [x] Rename `modules/assistant` -> `modules/ai` (`ai.routes/controller/service/validation.ts` + `gemini.ts`); canonical path `POST /api/ai`, alias `POST /api/assistant` kept.
- [x] Follows https://aistudio.google.com/docs/get-started (JavaScript): `@google/genai`, `new GoogleGenAI({ apiKey })`, `interactions.create({ model, input })`, `output_text`, multi-turn `previous_interaction_id`.
- [x] Add `faq.ts` (KrishiHaat preorder/delivery/refund/harvest policies).
- [x] Add `data-intent.ts` (open-batches, crops, my-latest-order, my-payment, my-batch-orders, latest-payment) and inject scoped DB context in the service.
- [x] Client: chat moved to `components/dashboard/assistant-chat.tsx`.
- [x] Live test: mango recommendation answered from real seeded batch data (Gemini 503 high-demand is transient and handled).

## Phase 3 — Client path/naming cleanup (done)
- [x] Commit legacy dashboard route redirects to canonical role routes.
- [x] Move manager/table components out of `app/dashboard/*` into `src/components/dashboard/`.
- [x] Delete legacy route folders; canonical pages only: `dashboard/admin/*`, `dashboard/operator/*`, `dashboard/user/*`, `dashboard/profile`, `dashboard/assistant`.
- [x] Remove duplicate `(dashboard)/orders` route; move `preorder-form`/`batch-filters`/navbar/footer to `components/site/`.
- [x] Sidebar/navbar/payment-result links updated to canonical routes; every dashboard page opts out of instant validation (`export const instant = false`), assistant also streams behind an in-page Suspense boundary.
- [x] 64-district dropdowns everywhere (register, profile, add-batch, pre-order, batch filter) via `src/lib/districts.ts`.
- [x] `/batches`: shared equal-height `BatchCard` grid (same card as home), category filter wired end-to-end, page size 9, page-number pagination.

## Phase 4 — Remaining assignment gaps (done)
- [x] Motion (framer-motion) on hero + batch cards (`components/site/motion-reveal.tsx`).
- [x] `loading.tsx` skeletons for public + dashboard routes.
- [x] Admin chart from `revenueByCategory` aggregation (Recharts bar chart).
- [x] Home dynamic section: 6 latest open batches; How-it-works updated to the assignment's 4 steps.
- [x] Seed script `src/scripts/seed.ts` and run: 8 crops, 10 batches (open/sold out/dispatched/delivered/cancelled), 14 orders, 14 payments. Demo auth accounts created via sign-up + DB role/verification set (see client README).

## Phase 5 — README, deploy, final QA (README + local QA done; deploy pending)
- [x] Client + server README: name, purpose, live URL target, test credentials, features, AI note, packages, env list, seed instructions.
- [x] Local end-to-end checks: client + server production builds pass; seeded `/api/batches` (incl. category filter) 200; AI `/api/ai` answered from DB context; order create 201; SSLCommerz sandbox init 200 with a real gateway URL (test store `testbox` — local `.env` still needs the owner's own sandbox store for their deployment).
- [ ] Deploy client (Vercel) + server (Render) — needs the owner's Vercel/Render login; code is deploy-ready (env-based CORS/JWKS issuer/callback URLs, `.env.example` files complete).
- [ ] Browser-complete a sandbox checkout (test card on the gateway page) to observe the success callback + stock decrement visually.
- [ ] Final 50 + 10 marks checklist against SRS/traceability after deployment.
