# BTECH Concept Proposal (Innovation Approval Stage)

**Project Title:** FarmLink — A Web-Based Direct Farm-to-Buyer Marketplace for Smallholder Farmers in Ghana  
**Student Name:** [Student Name]  
**Index Number:** [Index Number]  
**Department/Programme:** [Department / Programme]  
**Institution:** [Institution Name]  
**Supervisor:** [Supervisor Name]  
**Date:** [Date]

## 1. Problem statement

Smallholder farmers in Ghana produce a large share of food crops but often face weak market access, price opacity, post-harvest losses, and reliance on intermediaries. Perishable vegetables and staples can lose value before reaching buyers because farmers lack reliable channels to advertise stock, negotiate transparently, and coordinate delivery. Buyers (households, restaurants, retailers, and institutions) also struggle to find trusted local supply, confirm availability, and track orders.

These problems are visible in Ghanaian value-chain studies. For example, research on tomato postharvest losses in Ghana highlights quality and handling losses across the supply chain (Wongnaa et al., 2023), while studies of vegetable marketing and postharvest management in Ghana report market-access and spoilage constraints that reduce farmer income (Nenguwo, 2015; Osei-Kwarteng, Donkoh, & Owusu, 2017; Sugri et al., 2021). Digital agriculture and mobile-money services offer a practical channel for addressing coordination and payment frictions (Abdul-Rahaman & Abdulai, 2021; Asravor, Boakye, & Essuman, 2021).

## 2. Proposed solution / innovation

FarmLink is a web-based marketplace that connects farmers directly with buyers and supports the transaction workflow end-to-end:

- Farmer/product listing with crop, quantity, price, location, and harvest details.
- Buyer discovery through search, category, and region filters.
- Order placement with transparent server-calculated pricing.
- Escrow-style wallet hold for in-platform wallet payments (funds held and released/refunded based on order outcome).
- Logistics coordination (farm pickup / third-party/self-pickup options, driver assignment, driver-reported route updates).
- In-app messaging, notifications, and dispute handling.
- Admin controls for platform settings, verification review, and marketplace oversight.
- AI-assisted decision support (Ask Farm AI / market insights) where configured.

The innovation is not merely a static website: it is a role-aware transaction platform (farmer, buyer, logistics, admin) designed for Ghanaian market realities (mobile-web access, Mobile Money-aware flows, region-based discovery).

## 3. Objectives

1. Design and prototype a digital marketplace that enables farmers to list produce and buyers to place orders directly.
2. Implement role-based access and core transaction workflows (listing, order, payment-hold, logistics, messaging).
3. Reduce information asymmetry by showing product origin region, price, availability, and order status.
4. Provide an auditable, honest prototype that can be evaluated through usability and functional testing.
5. Document the design, implementation, testing, and evaluation evidence required by the BTECH brief.

## 4. Target users / beneficiaries

- **Primary:** Smallholder and medium-scale crop farmers in Ghana.
- **Secondary:** Individual consumers, restaurants, retailers, and bulk buyers.
- **Supporting:** Logistics drivers/partners and platform administrators.
- **Beneficiaries:** Farmers gain market reach and clearer pricing; buyers gain traceable local sourcing; communities benefit from improved food distribution.

## 5. Scope (prototype)

**In scope:** web app (Next.js) + API (Express/TypeScript) + MongoDB/Prisma data model; authentication; role dashboards; marketplace; checkout/orders; wallet escrow; logistics route tracking (driver-reported); chat; notifications; admin settings; basic AI/insights endpoints.

**Out of scope (current prototype):** live Mobile Money/bank payment provider integration, automatic GPS geocoding, production KYC/identity provider integration, native mobile apps, real-time IoT tracking.

## 6. Expected impact

If piloted and integrated with real payment/logistics partners, FarmLink could reduce market-search costs, improve price transparency, shorten transaction coordination time, and create a digital record for orders and disputes. The prototype demonstrates technical feasibility and provides a base for field validation.

## 7. Methodology summary

The project follows an engineering design process: problem analysis (secondary research + instruments), requirements, system design (UML/architecture/data model), prototype implementation, functional/usability testing, and evaluation. Evidence is drawn from the running codebase, screenshots, test outputs, and user-study instruments.

## 8. Key references (preview)

Abdul-Rahaman, A., & Abdulai, A. (2021). Mobile money adoption, input use, and farm output among smallholder rice farmers in Ghana. *Agribusiness, 38*(1), 236–255. https://doi.org/10.1002/agr.21721  
Asravor, R. K., Boakye, A. N., & Essuman, J. (2021). Adoption and intensity of use of mobile money among smallholder farmers in rural Ghana. *Information Development, 38*(2), 204–217. https://doi.org/10.1177/0266666921999089  
Wongnaa, C. A., et al. (2023). Postharvest losses and mitigating technologies: Evidence from Upper East Region of Ghana. *Sustainable Futures, 6*, 100048. https://doi.org/10.1016/j.sftr.2023.100048
