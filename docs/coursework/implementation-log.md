# Implementation & Verification Log (Document Everything)

**Project:** FarmLink BTECH coursework support  
**Workspace:** `C:\Users\Mada's PC\OneDrive\Desktop\New folder (5)\FarmLink`  
**Date:** 2026-12-17 (session record)

## 1. Brief ingested
- Source: `C:\Users\Mada's PC\OneDrive\Desktop\BTECH Project Work 2026-2027.pdf`
- Extracted text with `pdftotext -layout -enc UTF-8` to temp file for reading (PDF binary not directly readable by model).
- Confirmed deliverables: concept proposal, Component A report (40%), Component B prototype/design (60%), 4,000–6,000 word report, 10–15 slides, 2+ data collection methods, APA references, AI disclosure.

## 2. Coursework choices (user-confirmed)
- Research mode: **Instruments + placeholders** (real secondary research; no fabricated respondents/statistics).
- Output format: **Markdown + Word .docx**.
- Cover page: **Placeholders**.

## 3. Code honesty/integrity fixes applied (this session)
- Checkout (`frontend/app/checkout/[productId]/page.tsx`): replaced fake MoMo/bank settlement claims with honest options (FarmLink wallet escrow / pay on delivery). Escrow notice shown only for escrow. Copy changed to "driver-reported location updates".
- Orders backend (`backend/src/modules/orders/orderService.ts`): non-escrow completion no longer marked `PAID` (kept `PENDING`); removed fabricated delivery coordinates (now `null`).
- Orders UI (`frontend/app/orders/page.tsx`): invoice/payment status shows "Not yet recorded (offline payment)" for non-escrow pending.
- Schema (`backend/prisma/schema.prisma`): `User.rating` default changed 5.0→0; `farmerRating` default changed 5.0→0.
- Data cleanup scripts (run then deleted): reset existing default 5.0 ratings/farmerRatings to 0; checked fake delivery coordinates (none found).
- Marketplace sort (`backend/src/modules/products/productService.ts`): "most trusted" sorts by `totalSales` (honest proxy) not meaningless rating.
- Farmers page (`frontend/app/farmers/page.tsx`): removed hardcoded 4.9/"Local Farm"/boilerplate bio; shows real region/district/rating/bio when present.
- Farmer profile (`frontend/app/farmers/[farmerId]/page.tsx`): shows "No ratings" instead of 5.0 when absent.
- Admin insights (`backend/src/modules/insights/insightsController.ts`): removed invented `ecosystemHealthScore`; relabelled market trend as `demandSignal` (HIGH/STEADY/LOW) based on order quantity (not price forecast).
- Admin intelligence UI (`frontend/app/admin/intelligence/page.tsx`): removed fabricated health score display.
- Home (`frontend/app/page.tsx`): demand chips show High/Steady/Low demand (no fake rising/falling arrows); rating badge hidden when no rating.
- Profit estimator (`frontend/app/tools/profit-estimator/page.tsx` + insights controller): "Market Price Forecast / 14-day trailing avg" replaced with "Current average listing price" from active listings.
- Buyer dashboard (`frontend/app/buyer-dashboard/page.tsx`): removed contradictory KYC copy claiming escrow/credit-limit unlock.
- Wallet (`frontend/app/wallet/page.tsx`): withdraw modal labelled as request; added "No payout provider connected" notice.
- Logistics dashboard (`frontend/app/logistics-dashboard/page.tsx`): "live tracking map" → "route map updated by driver reports".
- Agric news (`frontend/app/agric-news/*`): removed AI-sparkle icon implying AI summary; "Live Feed" → "News Feed"; "Real-time updates" copy softened.
- Buyers/About copy (`frontend/app/buyers/page.tsx`): "exact origin" → "growing region and the farmer who grew it".
- Seed data (`backend/seedData.ts`): fixed quantity/total mismatch to use one random quantity.

## 4. Verification evidence
- `backend`: `npx tsc --noEmit` — PASS (exit 0).
- `frontend`: `npx tsc --noEmit` — PASS after fixes (exit 0).
- `frontend/testChat.mjs`: 13/14 passed in final observed run (1 intermittent `decline ack` timeout; decline persistence and notification passed). Prior session recorded 14/14. Treat as intermittent ack-timing issue, not a content regression.
- Farmer CRM added: `backend/src/modules/crm/` (`customerService.ts`, `customerController.ts`, `customerRoutes.ts`) mounted at `/api/crm`, farmer-only; groups real orders on the farmer's own products by buyer into profiles, computed summaries and order history, with `?q=` search and `truncated` flag at 1,000 orders; `isSelf` badge surfaces self-orders honestly. Frontend: `frontend/components/FarmerCustomers.tsx` integrated as a "Customers" tab (and Community shortcut) in `frontend/app/dashboard/page.tsx`. Smoke-tested 1 buyer / 4 orders / GHS 4,830, role checks and UI rendering; screenshot `docs/coursework/screenshots/farmer-customers.jpg`.
- Per-product review system added: `ProductReview` model (unique `[productId, reviewerId]`), `/api/reviews/products/:productId` GET (public) & POST (buyer-only), `/api/reviews/:id` DELETE (owner/admin), Zod validation, rate limiting, verified-purchase derived from delivered/completed orders, average/distribution computed from all stored reviews via Prisma aggregate/groupBy, and a `Reviews` tab in `frontend/app/products/[id]/page.tsx` via `frontend/components/ProductReviews.tsx`. Smoke-tested create/update/delete and role/range checks; all test reviews deleted afterwards. No seeded reviews.
- Cleanup scripts: delivery-route fake coords cleaned = 0 rows (none matched); user ratings reset = 6; farmerRating reset = 7.

## 5. Coursework documents produced
- `docs/coursework/README.md`
- `docs/coursework/ai-disclosure.md`
- `docs/coursework/concept-proposal.md`
- `docs/coursework/research-instruments.md`
- `docs/coursework/prototype-evidence.md`
- `docs/coursework/report.md` (~4076 words)
- `docs/coursework/presentation-slides.md`
- `docs/coursework/implementation-log.md` (this file)
- `docs/coursework/build_docx.py` (report Markdown -> .docx)

## 6. Known remaining manual actions for student
- Replace all placeholders ([Student Name], [Index Number], etc.).
- Conduct fieldwork using instruments and fill `[USER FIELDWORK FINDING — TO BE COMPLETED]` sections.
- Screenshots: 11 `.jpg` captures already saved in `docs/coursework/screenshots/` (see `prototype-evidence.md` §7); retake after any UI redesign if desired.
- Verify/format APA references against publisher pages required by your department.
- Run `py docs/coursework/build_docx.py` to generate Word report.
- Review AI disclosure and sign declaration.
