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

## Phase 0 — Docs foundation (this phase)
- [x] Update `docs/database/collections.md` to match current Mongoose models.
- [x] Update `docs/api/endpoints.md` (batch category/default limit 9, stats + alias paths).
- [x] Update `docs/domain/business-rules.md` (total formula, batch/crop guards).
- [x] Add `docs/requirements/SRS.md`.
- [x] Add `docs/requirements/REQUIREMENT_TRACEABILITY.md`.
- [x] Add this task breakdown; update `docs/planning/progress.md` (server + client).

## Phase 1 — Server naming/structure cleanup
- [ ] `lib/asyncHandler.ts` -> `lib/async-handler.ts`, `lib/httpError.ts` -> `lib/http-error.ts`, `lib/stripUndefined.ts` -> kebab name.
- [ ] `middleware/auth.middleware.ts` -> `middleware/require-role.ts`; `error.middleware.ts` -> `error-handler.ts`.
- [ ] Move stats endpoints into their module route files; remove double-mount of user routes in `routes/index.ts` (keep assignment API paths).
- [ ] Apply the client SRV fix pattern to server startup (explicit resolver URI) instead of `dns.setServers` in `server.ts`.
- [ ] Verify `npx tsc --noEmit` (server) after each rename commit.

## Phase 2 — AI module to PH chat pattern
- [ ] Rename `modules/assistant` -> `modules/ai` (`ai.routes/controller/service/validation.ts` + `gemini.ts`).
- [ ] Follow https://aistudio.google.com/docs/get-started (JavaScript): `@google/genai`, `new GoogleGenAI({ apiKey })`, `interactions.create({ model, input })`, `output_text`, multi-turn `previous_interaction_id`. One live test call first.
- [ ] Add `faq.ts` (KrishiHaat preorder/delivery/refund/harvest policies).
- [ ] Add `data-intent.ts` (open-batches, crops, my-latest-order, my-payment) and inject scoped DB context in the service.
- [ ] Client: move chat UI to `components/dashboard/ai-chat-panel.tsx`, thin page at `dashboard/assistant`.

## Phase 3 — Client path/naming cleanup
- [x] Commit legacy dashboard route redirects to canonical role routes.
- [ ] Move manager/table components out of `app/dashboard/*` into `src/components/dashboard/` with full kebab names.
- [ ] Delete legacy route folders; canonical pages only: `dashboard/admin/*`, `dashboard/operator/*`, `dashboard/user/*`, `dashboard/profile`, `dashboard/assistant`.
- [ ] Remove duplicate `(dashboard)/orders` route; move `preorder-form`/`batch-filters` to `components/site/`.
- [ ] Verify `npm run build` (client) after each move commit.

## Phase 4 — Remaining assignment gaps
- [ ] Motion (framer-motion) on hero + batch cards.
- [ ] `loading.tsx` skeletons for public + dashboard routes.
- [ ] Admin chart from `revenueByCategory` aggregation.
- [ ] Seed script: 8+ crops, admin, 2 verified + 1 unverified operator, buyer, 10+ batches (open/sold out/dispatched/delivered/cancelled), paid orders/payments.

## Phase 5 — README, deploy, final QA
- [ ] Client + server README: name, purpose, live URL, test credentials, features, AI note, packages, env list.
- [ ] Deploy client (Vercel) + server (Render); production domain in BetterAuth trusted origins + CORS; SSLCommerz callbacks on server URL.
- [ ] End-to-end test on live site: register -> verify -> batch -> pre-order -> pay -> dispatched/delivered; oversell test; reload test on private routes.
- [ ] Final 50 + 10 marks checklist against SRS/traceability.
