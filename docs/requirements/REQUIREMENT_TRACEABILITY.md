# Requirement Traceability

Assignment requirement -> where it lives in this project.
Client repo = `client/`, server repo = `server/`. Kept in sync with
`docs/planning/TASK_BREAKDOWN.md`.

| Requirement | Client | Server |
|---|---|---|
| 5 collections (`user`, `crops`, `batches`, `orders`, `payments`) | — | `src/modules/*/*.model.ts`, `docs/database/collections.md` |
| BetterAuth + MongoDB adapter, additional fields, Google login | `client/src/lib/auth.ts`, `app/api/auth/[...all]/route.ts`, login/register pages | verifies JWT (`src/lib/jwt.ts`, `middleware/`) |
| Register validation + role rules (no admin self-select) | register page + `lib/validation/auth.ts` | DB hook in `client/src/lib/auth.ts`; role read from DB server-side |
| Operator verification banner + blocked add-batch | operator dashboard pages | `verifyVerifiedOperator` guard on batch writes |
| Crop CRUD (admin) | `dashboard/admin/crops` | `modules/crop` |
| Batch create/edit/delete/status + cascade to orders | `dashboard/operator/my-batches`, `add-batch` | `modules/batch` (status cascade in service) |
| Public home (6 latest open), `/batches`, `/batches/[id]`, `/about`, 404 | `(public)` pages, `not-found.tsx` | `GET /api/batches`, `GET /api/batches/:id` |
| Pre-order form + live price summary + server re-validation | `[id]/preorder-form.tsx` | `modules/order` (server total) |
| SSLCommerz init + validation + success/fail/cancel pages | `(public)/payments/[status]`, dashboard payment pages | `modules/payment` |
| User dashboard: stats, orders (filter), payment history | `dashboard/user/*` | `GET /api/user/stats`, `modules/order`, `modules/payment` |
| Operator dashboard stats (aggregation) | `dashboard/operator` | `GET /api/operator/stats` |
| Admin dashboard stats + revenue-by-category | `dashboard/admin` | `GET /api/admin/stats` |
| Profile update (all roles) | `dashboard/profile` | BetterAuth session + user module |
| AI assistant (Gemini, key server-only, DB context by intent + FAQ) | `dashboard/assistant` (`components/dashboard/assistant-chat`) | `modules/ai` (`/api/ai`, alias `/api/assistant`) |
| Challenge 1: server search/filter/sort on `/batches` | `batches/batch-filters.tsx` (URL params) | `modules/batch` list query |
| Challenge 2: token + role middlewares | sends Bearer JWT (`lib/api.ts`) | `middleware/auth.middleware.ts` |
| Challenge 3: server pagination (9/page) | pagination links on `/batches` | `modules/batch` (`skip`/`limit`, total count) |
| Challenge 4: no overselling (atomic decrement) | sold-out/refund message on payment result | `modules/payment` guarded `findOneAndUpdate` |
| Seed data (8 crops, 2 verified operators, 10+ batches, paid orders) | demo accounts via sign-up | `src/scripts/seed.ts` (run done: 8/10/14/14) |
| Motion animation (hero + batch cards) | `components/site/motion-reveal.tsx` (framer-motion) | — |
| Route `loading.tsx` skeletons | `(public)/loading.tsx` + `(dashboard)/loading.tsx` | — |
| README (name, purpose, live URL, credentials, packages, AI note) | `client/README.md` | `server/README.md` |
| Deploy (Vercel + Render), CORS/trusted origins, callback URLs | pending — needs owner's Vercel/Render login | pending — same; env-based callbacks ready |
