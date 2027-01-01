# BTECH Presentation Slides (10–15 Slides)

**Project:** FarmLink — A Web-Based Direct Farm-to-Buyer Marketplace for Smallholder Farmers in Ghana  
**Student:** [Student Name] | [Index Number] | [Department] | [Institution]  
**Supervisor:** [Supervisor Name] | **Date:** [Date]

---

## Slide 1 — Title
- **FarmLink: A Web-Based Direct Farm-to-Buyer Marketplace for Smallholder Farmers in Ghana**
- Student name / index / department / supervisor
- Course: BTECH Project Work 2026/2027

*Speaker note:* Introduce self and the problem area (agricultural market access in Ghana).

---

## Slide 2 — Problem
- Smallholder farmers struggle with limited buyer access, price opacity, and postharvest losses.
- Buyers struggle to find trusted, available local produce.
- Transactions are often informal, with weak records and delayed coordination.
- Evidence: Ghana postharvest/market studies (Wongnaa et al., 2023; Sugri et al., 2021); agriculture employs ~35% of Ghana's workforce (OWID/WDI).

*Visual:* problem icons (farmer → middlemen → buyer, broken chain).

---

## Slide 3 — Proposed Solution (FarmLink)
- Role-based web marketplace connecting **Farmers, Buyers, Logistics, Admin**.
- Core workflow: list produce → discover → order → escrow/payment record → delivery → confirm.
- Built as a high-fidelity web prototype (Next.js + Express + MongoDB).

*Visual:* simple system diagram.

---

## Slide 4 — Objectives
- Analyse market-access and transaction challenges.
- Design a role-based marketplace for Ghana.
- Implement a working prototype with core transaction flows.
- Test/evaluate technical feasibility and usability.
- Document limitations and recommendations.

---

## Slide 5 — Literature / Existing Solutions
- Mobile money adoption improves farm outcomes in Ghana (Abdul-Rahaman & Abdulai, 2021; Asravor et al., 2021).
- E-commerce can support smallholder market participation (Morepje et al., 2024).
- Existing platforms: Farmerline, AgroCenta, Esoko (market info/value-chain services).
- **Gap:** lightweight end-to-end listing-to-order workflow with transparent payment/logistics states.

---

## Slide 6 — Methodology
- Design-science/engineering approach.
- Secondary research (literature, OWID/WDI, existing solutions).
- Primary instruments prepared: farmer questionnaire, buyer interview guide, usability checklist.
- Prototype build → functional tests → evaluation.

*Visual:* method flowchart.

---

## Slide 7 — System Architecture
- Frontend: Next.js (TypeScript) role dashboards.
- Backend: Express/TypeScript REST API + Socket.IO.
- Database: MongoDB via Prisma.
- Modules: auth, products, orders, wallet, logistics, chat, disputes, CRM, reviews, admin.

*Visual:* architecture block diagram.

---

## Slide 8 — Key Features (Prototype)
- Farmer: profile + product listing management + customer records from real orders.
- Buyer: search/filter marketplace, product detail, checkout, order tracking.
- Wallet escrow (sandbox ledger) for in-platform payments.
- Logistics: route assignment and driver-reported status updates.
- Messaging/offers, per-product buyer reviews, disputes, admin settings.

*Visual:* screenshots collage.

---

## Slide 9 — Prototype Demo (Live / Screenshots)
- Demo flow: marketplace → product → checkout → order → tracking.
- Show honest payment options: "FarmLink wallet (escrow)" vs "Pay on delivery (no funds collected)".
- Show admin/settings and logistics dashboard.

*Speaker note:* If live demo fails, use screenshots in Appendix D.

---

## Slide 10 — Results (Technical)
- Backend TypeScript compile: PASS.
- Frontend TypeScript compile: PASS.
- Chat/offer regression: 13/14 passes (1 intermittent ack timeout; state persisted).
- Integrity fixes: removed fake payment claims, fake coordinates, default 5.0 ratings, invented health score; added real per-product buyer reviews (no seeded reviews).
- Fieldwork: instruments ready; results to be inserted after data collection.

---

## Slide 11 — Discussion
- Prototype proves technical feasibility of a role-based farm marketplace.
- Honest system states improve trust (no fake settlement/GPS/ratings).
- Main gap: real integrations (MoMo, GPS, KYC) and real user pilot data.

---

## Slide 12 — Limitations
- No live payment provider (sandbox wallet only).
- No live GPS/geocoding (driver-reported updates).
- No production KYC; in-prototype reviews are not payment-provider verified.
- Primary fieldwork pending (templates provided, no fabricated data).

---

## Slide 13 — Conclusion & Recommendations
- FarmLink demonstrates a viable digital farm-to-buyer workflow for Ghana.
- Next steps: integrate MoMo/bank payments, geocoding, pilot study, payment-verified reviews, security/governance.
- Potential impact: better market access, transparency, and transaction records.

---

## Slide 14 — References
- Abdul-Rahaman & Abdulai (2021). *Agribusiness*. https://doi.org/10.1002/agr.21721
- Asravor et al. (2021). *Information Development*. https://doi.org/10.1177/0266666921999089
- Peprah et al. (2020). *SAGE Open*. https://doi.org/10.1177/2158244020931114
- Morepje et al. (2024). *Sustainability*. https://doi.org/10.3390/su16156496
- Wongnaa et al. (2023). *Cogent Food & Agriculture*. https://doi.org/10.1080/23311932.2023.2187183
- Our World in Data (2026). Employment in agriculture.

---

## Slide 15 — Thank You / Q&A
- Thank you.
- Questions?
- Contact: [email/phone]
- Project repo/demo: [local FarmLink prototype]
