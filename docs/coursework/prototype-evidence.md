# Prototype Evidence (Component B)

**Project:** FarmLink  
**Student:** [Student Name] — [Index Number]

This document provides the prototyping evidence required by the BTECH brief (Component B, 60%). It describes low-, medium-, and high-fidelity artefacts and maps them to the running FarmLink system.

## 1. Prototype levels

| Level | Evidence in this project | Status |
|---|---|---|
| Low-fidelity | User journey maps + screen inventory + paper/wireframe descriptions (below) | Included |
| Medium-fidelity | Architecture/flow diagrams and data-model mapping (below) | Included |
| High-fidelity | Working Next.js/Express/MongoDB prototype in this repo; screenshots in `screenshots/` | Implemented (running code) |

## 2. User journeys

### Journey A — Farmer lists produce
1. Register/login as FARMER.
2. Complete farm profile (farm name, type, region/district, products).
3. Open dashboard → create product listing (name, category, quantity, unit, price, region, description/image).
4. Listing appears in marketplace; farmer receives orders/notifications.

### Journey B — Buyer purchases produce
1. Register/login as CUSTOMER.
2. Browse marketplace (search/filter by category, region, price).
3. Open product detail → view farmer/region/quantity/price.
4. Checkout: confirm quantity, delivery region, logistics option, payment source (FarmLink wallet escrow or pay-on-delivery record).
5. Place order → track status on Orders page → confirm receipt (escrow release when wallet escrow used).

### Journey C — Logistics fulfilment
1. Logistics user receives/accepts route.
2. Updates route status (accepted/at pickup/in transit/delivered) and reports location.
3. Buyer sees driver-reported tracking updates on order tracking.

### Journey D — Admin oversight
1. Admin logs in.
2. Reviews users/listings/orders/disputes.
3. Updates platform settings (e.g., platform fee) and verification decisions.

## 3. Information architecture (screen map)

```text
Public
 ├─ Home (/)
 ├─ Marketplace (/marketplace)
 ├─ Product detail (/products/[id])
 ├─ Farmers (/farmers, /farmers/[farmerId])
 ├─ Agric News (/agric-news)
 ├─ Tools (/tools/profit-estimator)
 ├─ Login/Register (/login, /register)
 └─ Static pages (about, buyers, sellers, logistics, faq, etc.)

Authenticated
 ├─ Farmer dashboard (/dashboard)
 ├─ Buyer dashboard (/buyer-dashboard)
 ├─ Checkout (/checkout/[productId])
 ├─ Orders (/orders)
 ├─ Wallet (/wallet)
 ├─ Messages/Chat (/messages, /chat/[id])
 ├─ Disputes (/disputes)
 ├─ Logistics dashboard (/logistics-dashboard/*)
 └─ Admin (/admin/*)
```

## 4. System flow (medium-fidelity)

```text
[Farmer] --list product--> [FarmLink Web/API] --store--> [MongoDB]
[Buyer]  --search/order--> [FarmLink Web/API] --create order--> [Orders]
[Buyer]  --wallet escrow--> [Wallet hold] --release/refund--> [Wallet txns]
[System] --create route--> [DeliveryRoute] <--status/location-- [Logistics]
[Users]  --messages/offers--> [Chat/Conversation/Message]
[Admin]  --settings/verification--> [PlatformSettings/User/Product]
```

## 5. Data model (from Prisma schema)

Core entities (see `backend/prisma/schema.prisma`): `User` (roles FARMER/CUSTOMER/LOGISTICS/ADMIN), `Product`, `Order`, `DeliveryRoute`, `Transaction` (wallet), `Conversation`/`ConversationMessage`, `Dispute`, `ProductReview` (real buyer reviews; unique per buyer/product), `PlatformSettings`.

Role-specific fields support the coursework's role-based design:
- Farmer: farmName/farmType/region/district/certifications/primaryProducts.
- Buyer: businessType/businessName/preferredCategories.
- Logistics: logisticsType/vehicleType/coverageRegions/baseOfOperations.

## 6. Key implemented prototype features (evidence)

- Role-aware registration and profile capture.
- Marketplace listing/search/filter and product detail pages.
- Checkout with server-side quote and explicit payment-source choice.
- Escrow wallet hold/release/refund logic (wallet payment path).
- Order lifecycle + delivery route creation (no fake coordinates; coordinates null when unknown).
- Logistics dashboard and driver-reported route updates.
- Messaging with offer/accept-decline flow.
- Admin settings persisted in DB and consumed by admin finance UI.
- Per-product buyer reviews/ratings (1?5 stars, one review per buyer per listing) with real average/distribution computed from stored reviews and "Verified purchase" derived from delivered/completed orders; no seeded reviews.
- Farmer-side customer relationship view (`/api/crm/customers`, "Customers" tab in the farmer dashboard): buyer profiles, search, order summary and expandable purchase history derived exclusively from the farmer's own real orders; no imported CRM, credit scores or inferred contact lists.
- Honest UI states for unimplemented capabilities (no payout provider, no live GPS feed, no fabricated ratings).

## 7. Screenshots captured (`screenshots/`)

These were captured from the running app for the report appendix:
1. `home.jpg` — homepage/market overview.
2. `marketplace.jpg` — marketplace filters/listings.
3. `product-detail.jpg` — product detail with the "Reviews" tab open (buyer review form and honest "No reviews yet" state).
4. `checkout.jpg` — checkout showing honest payment options.
5. `orders.jpg` — order tracking/status.
6. `farmer-dashboard.jpg` — farmer dashboard.
7. `wallet.jpg` — wallet with sandbox notice.
8. `admin-settings.jpg` — admin settings page.
9. `logistics-dashboard.jpg` — logistics routes view.
10. `messages.jpg` — chat/messages.
11. `farmer-customers.jpg` — farmer dashboard "Customers" tab with buyer profile and expanded order history.

All screenshots were captured from the running prototype (`http://localhost:3000`, browser viewport) against the development database in this workspace.

## 8. Iteration notes (honesty fixes made during prototype hardening)

| Issue found | Change made | Why |
|---|---|---|
| Checkout implied MoMo/bank settlement existed | Replaced with "FarmLink wallet (escrow)" vs "Pay on delivery (no funds collected)" | No payment provider integrated |
| Delivery routes stored fake Accra coordinates | Store null coordinates when no geocoding exists | Prevents fabricated map locations |
| Users defaulted to 5.0 rating with no rating system | Default rating 0; UI shows "No ratings"; added real `ProductReview` system (buyer-only, one per product, verified-purchase derived from orders) | Avoid fabricated trust signals while enabling genuine per-product reviews |
| "Ecosystem Health Score" was arbitrary | Removed invented score; kept real counts | Metrics must be explainable |
| "Rising/Falling" price labels were quantity thresholds | Re-labelled as demand signal (High/Steady/Low demand) | Avoid fake price-trend claim |
| Profit estimator called "forecast" | Re-labelled as current average listing price | No historical forecast model |
| Withdraw modal implied MoMo payout | Added "no payout provider connected" notice | Prevent false payout expectation |

## 9. Known limitations (to state honestly in report)

- No live Mobile Money/bank API; wallet is a sandbox ledger.
- No automatic GPS/geocoding; tracking is driver-reported.
- No production identity verification provider/KYC integration.
- No real buyer reviews have been submitted yet; the review endpoint and UI are live but no reviews are seeded (the page displays "No reviews yet" / `—` until a buyer submits one).
- The farmer CRM is scoped to buyers with recorded orders on the farmer's own listings; it does not import external contacts or compute credit/payment-reliability scores.
- AI features depend on external model configuration and are optional.
