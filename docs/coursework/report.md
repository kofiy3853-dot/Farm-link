# BTECH Project Report

**Project Title:** FarmLink — A Web-Based Direct Farm-to-Buyer Marketplace for Smallholder Farmers in Ghana  
**Student Name:** [Student Name]  
**Index Number:** [Index Number]  
**Department / Programme:** [Department / Programme]  
**Institution:** [Institution Name]  
**Course:** [Course Code / Course Name]  
**Supervisor:** [Supervisor Name]  
**Date of Submission:** [Date]

---

## Declaration

I, [Student Name], declare that this project report is my own work and that all sources used have been acknowledged by means of references. This work has not been submitted in whole or in part for any other academic award.

**Signature:** ____________________  
**Date:** ____________________

## Acknowledgement

[Acknowledge supervisor, participants, family, and any support. Do not fabricate names.]

## Abstract

Smallholder farmers in Ghana face persistent market-access constraints, price opacity, postharvest losses, and weak coordination with buyers. This project proposes and prototypes FarmLink, a web-based direct farm-to-buyer marketplace designed to connect farmers, buyers, and logistics actors in one transaction workflow. The system was developed as a role-aware web application using Next.js, Express/TypeScript, Prisma, and MongoDB. Core features include product listing and discovery, order placement, wallet-based escrow handling for in-platform payments, logistics route coordination, messaging, dispute logging, and administrative controls.

The project followed an engineering design process: problem identification, secondary research, requirements analysis, system design, prototyping, testing, and evaluation. Evidence includes the implemented codebase, functional smoke tests, TypeScript compilation checks, and prototype screenshots. Fieldwork instruments (questionnaire, interview guide, observation checklist) were prepared for stakeholder validation; actual field responses are to be inserted by the researcher. The resulting high-fidelity prototype demonstrates technical feasibility for a Ghana-focused agricultural marketplace while identifying limitations around payment-provider integration, geocoding, identity verification, and real-world pilot evaluation.

**Keywords:** agricultural marketplace, smallholder farmers, Ghana, e-commerce, escrow, logistics, web application

---

## Table of Contents

1. Cover Page
2. Declaration
3. Acknowledgement
4. Abstract
5. Table of Contents
6. Chapter 1: Introduction
7. Chapter 2: Literature Review
8. Chapter 3: Research Methodology
9. Chapter 4: System Design and Development
10. Chapter 5: Results and Discussion
11. Chapter 6: Conclusion and Recommendations
12. References (APA Style)
13. Appendices

---

## Chapter 1: Introduction

### 1.1 Background of the study

Agriculture remains a central part of Ghana's economy and livelihoods. Our World in Data, drawing on World Bank and ILO modeled estimates, reports that agriculture accounted for about 35.2% of total employment in Ghana in 2024 and 34.6% in 2025 (Our World in Data, 2026). This indicates that a large share of Ghana's working population depends on agriculture-related income. Yet smallholder farmers frequently sell through fragmented channels where price information is limited, transport is costly, and produce can spoil before reaching profitable markets.

Digital tools can reduce some of these frictions. Mobile money has expanded digital transaction options in Ghana. Studies report that mobile money adoption is associated with improved welfare and farm outcomes among smallholder farmers (Abdul-Rahaman & Abdulai, 2021; Asravor, Boakye, & Essuman, 2021; Peprah, Oteng, & Sebu, 2020). At the same time, e-commerce platforms are increasingly discussed as channels for sustainable agricultural market participation in sub-Saharan Africa (Morepje, Sithole, Msweli, & Agholor, 2024). FarmLink is proposed within this context: a web-based marketplace that connects farmers directly with buyers and supports listing, ordering, payment-hold, logistics coordination, and communication.

### 1.2 Problem statement

Smallholder farmers in Ghana often lack direct, reliable access to buyers. The existing route to market commonly involves intermediaries, informal price negotiation, delayed payments, and weak records of transactions. Buyers also face uncertainty about availability, origin, quality, and delivery. The result is avoidable inefficiency: farmers may accept lower prices or lose produce, while buyers spend time searching for trustworthy supply.

The core problem addressed by this project is the absence of a simple, transparent digital workflow that allows Ghanaian farmers to publish produce, receive orders, coordinate delivery, and manage payments with clear status records. The problem is not only "no website"; it is the lack of an integrated role-based system that reflects real agricultural transactions.

### 1.3 Objectives of the project

**Main objective**

To design and implement FarmLink, a web-based direct farm-to-buyer marketplace prototype for Ghana.

**Specific objectives**

1. To analyse market-access and transaction challenges affecting farmers and buyers.
2. To specify functional and non-functional requirements for a role-based marketplace.
3. To design system architecture, data models, and user flows for farmers, buyers, logistics users, and administrators.
4. To implement a high-fidelity web prototype with core transaction features.
5. To test and evaluate the prototype using functional checks and prepared user-study instruments.
6. To document limitations and recommendations for real-world deployment.

### 1.4 Research questions

1. What market-access and transaction problems do farmers and buyers face in the current produce-selling process?
2. What features are required for a trustworthy direct farm-to-buyer digital marketplace in Ghana?
3. How can a web prototype support listing, ordering, payment handling, logistics coordination, and communication?
4. How usable and technically feasible is the FarmLink prototype based on functional tests and planned user evaluation?

### 1.5 Significance of the study

For farmers, FarmLink offers a channel to present produce directly to buyers with visible price, quantity, and region. For buyers, it offers searchable listings and order records. For logistics actors, it provides route assignment and status updates. For administrators, it provides oversight controls. Academically, the project demonstrates application of software engineering and HCI principles to an agricultural market problem. Practically, it produces a working prototype that can be piloted and extended.

### 1.6 Scope and limitations

The scope includes a web prototype with authentication, role-based dashboards, marketplace listing/discovery, checkout and orders, wallet escrow for in-platform payments, logistics route management, in-app messaging, farmer-side customer relationship records, per-product buyer reviews, disputes, and admin settings.

Limitations are stated honestly:
- No live Mobile Money or bank payment API is integrated; the wallet is a sandbox ledger for prototype demonstration.
- No automatic geocoding/GPS device integration; delivery coordinates are not fabricated and route updates are driver-reported.
- No production identity-verification provider is integrated.
- Per-product buyer reviews are implemented, but no real reviews have been collected in the prototype to date; "Verified purchase" is derived from delivered/completed orders rather than an external payment provider.
- Fieldwork findings are pending where marked `[USER FIELDWORK FINDING ? TO BE COMPLETED]`.

### 1.7 Organisation of the report

Chapter 1 introduces the problem and objectives. Chapter 2 reviews related literature and existing solutions. Chapter 3 explains the methodology and instruments. Chapter 4 presents system design and implementation. Chapter 5 presents results and discussion. Chapter 6 concludes and recommends future work. References and appendices follow.

---

## Chapter 2: Literature Review

### 2.1 Introduction

This chapter reviews literature on agricultural market access, postharvest losses, digital/mobile money adoption, and e-commerce in agriculture. It also compares existing digital solutions and identifies the gap FarmLink addresses.

### 2.2 Agricultural market-access challenges in Ghana

Market access is a recurring constraint in Ghanaian agricultural value chains. Wongnaa et al. (2023) studied tomato postharvest losses in Ghana's Upper East Region and found substantial postharvest losses, identifying handling, storage, and market-related factors as important contributors. Their work supports the need for systems that improve coordination and reduce delays between harvest and sale. Sugri et al. (2021) examined postharvest practices among vegetable farmers in Ghana and reported practices and constraints that affect produce quality and market outcomes.

Nenguwo (2015) discussed the role of market information and extension services in promoting safe vegetable production in Ghana, showing that farmers need better information channels and market linkages. Osei-Kwarteng, Donkoh, and Owusu (2017) analysed marketing margins and efficiency of the indigenous vegetable trade in Tamale, Ghana, indicating that marketing structures and transaction costs shape returns to producers and traders. Together, these studies support the problem statement: market coordination, information, and transaction efficiency matter.

### 2.3 Digital and mobile-money adoption

Mobile money is relevant because it provides a familiar digital transaction channel in Ghana. Abdul-Rahaman and Abdulai (2021) found that mobile money adoption among smallholder rice farmers in Ghana was associated with improved input use, farm output, and welfare outcomes. Asravor, Boakye, and Essuman (2021) examined adoption and intensity of mobile money use among rural smallholder farmers in Ghana, highlighting adoption determinants. Peprah, Oteng, and Sebu (2020) also reported relationships between mobile money use, output, and welfare among smallholder farmers in Ghana.

The implication for FarmLink is practical: a farm marketplace should be designed to fit mobile-access and mobile-money-aware contexts, but it must also be honest about whether a live payment integration exists. In this prototype, wallet/escrow flows are implemented as a controlled ledger to model the transaction lifecycle.

### 2.4 E-commerce and digital platforms for agriculture

Morepje et al. (2024) reviewed the influence of e-commerce platforms on sustainable agriculture practices among smallholder farmers in sub-Saharan Africa and found that digital platforms can support market participation and information access, while also facing adoption barriers. This supports FarmLink's rationale but also warns that usability, trust, cost, and infrastructure must be considered.

For FarmLink, trust is addressed through transparent listing details, order status records, escrow-style holding of in-platform funds, dispute records, and role-aware access. Usability is addressed through simple web flows and role-specific dashboards.

### 2.5 Existing solutions

| Solution | Observed focus (from public website) | Gap relevant to FarmLink |
|---|---|---|
| Farmerline | Digital tools/services for farmers and agribusiness support (Farmerline, n.d.) | Not positioned in this project as a direct buyer-facing marketplace checkout flow for local produce listings. |
| AgroCenta | Agricultural market access/value-chain services (AgroCenta, n.d.) | FarmLink prototype focuses on end-to-end web ordering, wallet escrow record, and role dashboards in one student-built system. |
| Esoko | Agricultural market information and digital services (Esoko, n.d.) | FarmLink adds direct listing-to-order workflow and logistics/chat/dispute modules in the same prototype. |

*Note:* The comparison is based on publicly visible positioning and the scope of this coursework prototype; it is not a claim of full commercial feature parity.

### 2.6 Research gap

The reviewed studies support the importance of market access, mobile-money-enabled transactions, and digital agriculture. However, there remains a practical gap for a lightweight, transparent, role-based marketplace prototype tailored to Ghanaian farm produce transactions, where farmers can list products and buyers can place and track orders with explicit payment-state handling. FarmLink addresses this gap by implementing and documenting a working end-to-end prototype.

### 2.7 Summary

Literature shows that market-access inefficiencies, postharvest losses, and transaction frictions affect Ghanaian farmers. Mobile money and digital platforms provide feasible channels for intervention, but adoption and trust remain important. FarmLink is designed as a prototype response to these findings.

---

## Chapter 3: Research Methodology

### 3.1 Introduction

This chapter describes the methods used to define, build, and evaluate FarmLink. The project uses a design-and-build methodology supported by secondary research and prepared primary-research instruments.

### 3.2 Research design

The project adopted an applied engineering/design-science approach:
1. Problem identification (literature + stakeholder problem framing).
2. Requirements gathering (secondary evidence + instrument design).
3. System design (architecture, data model, flows).
4. Prototype implementation (high-fidelity web app).
5. Testing and evaluation (functional, compile, smoke, usability checklist).
6. Documentation and reflection.

### 3.3 Data collection methods

The brief requires at least two data collection methods. This project uses:

**Method 1 ? Secondary research (completed).**
Peer-reviewed articles, official statistics, and existing-solution websites were reviewed. Sources were selected for relevance to Ghana/agricultural markets/digital adoption and verified through DOI/metadata where possible.

**Method 2 ? Questionnaire survey (instrument prepared; fieldwork to be completed).**
A farmer questionnaire was designed (Appendix A). It captures demographics, selling challenges, digital readiness, and FarmLink feature preferences.

**Method 3 ? Semi-structured interviews (instrument prepared; fieldwork to be completed).**
A buyer interview guide was designed (Appendix B) for households/restaurants/retailers.

**Method 4 ? Observation/usability testing (instrument prepared; can be run on prototype).**
A task-based observation checklist was designed (Appendix C) for evaluating the FarmLink prototype.

> **Fieldwork status:** No respondent data has been fabricated. Insert actual counts, quotes, and summaries in Section 5.2 after conducting the instruments.

### 3.4 Population and sampling (planned)

- Farmers: 20?40 respondents, purposive/convenience sampling from [Region/District].
- Buyers: 8?15 respondents across household/restaurant/retail segments.
- Usability participants: 5?10 mixed-role participants.

[USER FIELDWORK FINDING ? TO BE COMPLETED: record actual sample size, locations, and dates.]

### 3.5 Data analysis (planned)

- Quantitative questionnaire responses: descriptive statistics (frequencies, percentages, mean Likert scores).
- Qualitative interviews/observations: thematic grouping (trust, price, delivery, usability, payment).
- Prototype tests: pass/fail functional outcomes and defect logs.

### 3.6 Tools and technologies

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js (React, TypeScript) | Web UI and role dashboards |
| Backend | Node.js, Express, TypeScript | REST API and business logic |
| ORM/DB | Prisma + MongoDB | Data model and persistence |
| Auth | JWT/session-based app auth | Role-aware access |
| Realtime | Socket.IO | Chat/notifications |
| Validation | Zod | Input validation |
| Testing/checks | TypeScript `tsc --noEmit`, Node test script (`testChat.mjs`) | Static and functional checks |

### 3.7 Ethical considerations

Participants should give informed consent and may withdraw at any time. No sensitive personal data should be published. Passwords are stored hashed in the system. The report discloses AI assistance and does not fabricate results.

### 3.8 Summary

The methodology combines secondary research, system design, prototype implementation, and prepared primary instruments. This provides both technical evidence and a path for real stakeholder validation.

---

## Chapter 4: System Design and Development

### 4.1 Introduction

This chapter presents the design and implementation of the FarmLink prototype. It covers requirements, architecture, data model, key modules, and interface/prototype decisions.

### 4.2 Requirements analysis

#### 4.2.1 Functional requirements

| ID | Requirement | Prototype status |
|---|---|---|
| FR1 | Users can register/login with role (farmer, customer, logistics) | Implemented |
| FR2 | Farmers can create and manage product listings | Implemented |
| FR3 | Buyers can browse/search/filter products | Implemented |
| FR4 | Buyers can place orders with server-side price/fee calculation | Implemented |
| FR5 | Wallet escrow can hold/release/refund in-platform funds | Implemented (sandbox ledger) |
| FR6 | System creates delivery route for non-self-pickup orders | Implemented |
| FR7 | Logistics users can view/update assigned routes | Implemented |
| FR8 | Users can exchange messages and offers | Implemented |
| FR9 | Users can raise disputes | Implemented |
| FR10 | Admin can manage settings/users/listings/oversight | Implemented (selected controls) |
| FR11 | System displays market/news insights | Implemented (limited/conditional) |
| FR12 | Buyers submit per-product ratings/reviews; average computed from real reviews | Implemented (no seeded reviews) |
| FR13 | Farmers view buyer profiles, search customers and inspect purchase history | Implemented (derived from own real orders) |

#### 4.2.2 Non-functional requirements

- **Usability:** simple role-based navigation and clear status labels.
- **Security:** authenticated endpoints, role checks, password hashing, input validation.
- **Integrity:** server-side quote calculation; no fabricated coordinates/ratings in UI.
- **Maintainability:** modular backend (`modules/`), typed DTOs/schemas.
- **Honesty/transparency:** unavailable integrations are labelled (sandbox/no payout provider/driver-reported tracking).

### 4.3 System architecture

FarmLink uses a client-server architecture:

```text
[Next.js Frontend]  <-->  [Express/TypeScript API]  <-->  [MongoDB via Prisma]
       |                            |                           |
   Role dashboards            Business logic/modules         Persistent data
   Marketplace UI             Auth, orders, wallet           Users/products/orders
   Checkout/orders            logistics, chat, admin         routes/transactions
```

Supporting components include Socket.IO for real-time chat/notifications and optional AI/news integrations.

### 4.4 Use-case summary

| Actor | Main use cases |
|---|---|
| Farmer | Register, manage profile, list produce, receive orders, manage customer records, chat, view wallet |
| Buyer | Register, browse products, checkout, track orders, chat, rate/review products, dispute |
| Logistics | Accept/update delivery routes, report location/status |
| Admin | Review users/listings, manage settings, monitor ecosystem |

### 4.5 Data model

The Prisma schema models the core domain. Key entities:

- **User** ? identity, role, profile fields (farm/business/logistics), verification/rating fields.
- **Product** ? listing details (name, category, quantity, unit, price, region, images).
- **Order** ? buyer, product, quantity, pricing, status, payment method/status.
- **DeliveryRoute** ? order route, driver, pickup/dropoff, status, coordinates (nullable).
- **Transaction** ? wallet ledger entries (deposit/escrow hold/release/refund/withdrawal).
- **Conversation/ConversationMessage** ? chat and offer messages.
- **Dispute** ? order-linked dispute records.
- **ProductReview** ? buyer, product, 1?5 rating, optional comment, unique per buyer/product; average and distribution computed from stored reviews.
- **PlatformSettings** ? admin-controlled configuration.

### 4.6 Module implementation

#### 4.6.1 Marketplace and product discovery
The marketplace supports product listing and filtering by search/category/region. Product pages show farmer and region details. The UI avoids claiming exact farm geolocation when only region data exists.

#### 4.6.2 Checkout and orders
Checkout collects quantity, delivery region, logistics option, and payment source. The backend calculates quote totals server-side. Two payment paths are presented honestly:
- **FarmLink wallet (escrow):** holds funds in wallet ledger until completion/refund rules apply.
- **Pay on delivery (offline record):** records order without collecting funds through FarmLink.

This is an important integrity fix: earlier drafts/wording implied MoMo/bank settlement that was not integrated.

#### 4.6.3 Wallet and escrow
The wallet module records balance and transactions. Escrow hold deducts available balance and creates a hold transaction; release/refund updates balances accordingly. The wallet UI labels deposits as sandbox and warns that withdrawals have no payout provider connected.

#### 4.6.4 Logistics
For non-self-pickup orders, the system creates a delivery route record. Coordinates are stored as null when unknown (no fake default map pins). Logistics dashboards show routes and status updates; tracking is described as driver-reported.

#### 4.6.5 Messaging and negotiation
Chat supports real-time messaging and offer/counter-offer interactions. Automated tests (`frontend/testChat.mjs`) cover offer accept/decline and validation cases.

#### 4.6.6 Admin controls
Admin pages expose platform metrics and settings. Platform fee is stored in settings and read by admin finance views. Non-enforced settings are labelled as planned/not enforced where applicable.

### 4.7 User interface (high-fidelity prototype)

The high-fidelity prototype is the running FarmLink web application. Key screens are captured as screenshots (Appendix D): home, marketplace, product detail, checkout, orders, farmer dashboard, wallet, logistics, admin.

### 4.8 Summary

The system design translates the project objectives into a modular, role-aware web prototype. The implementation prioritises transparent transaction states and honest representation of non-integrated services.

---

## Chapter 5: Results and Discussion

### 5.1 Introduction

This chapter presents prototype results, functional verification evidence, planned fieldwork outputs, and discussion against the objectives.

### 5.2 Fieldwork results (to be completed by student)

**Instrument A ? Farmer questionnaire**
[USER FIELDWORK FINDING ? TO BE COMPLETED]
Insert: number of respondents, regions, key selling challenges, mobile-money usage rate, willingness to use FarmLink, and top requested features.

**Instrument B ? Buyer interviews**
[USER FIELDWORK FINDING ? TO BE COMPLETED]
Insert: buyer types interviewed, sourcing pain points, trust requirements, payment/delivery preferences, and reactions to prototype.

**Instrument C ? Usability observation**
[USER FIELDWORK FINDING ? TO BE COMPLETED]
Insert: task success rates, time-on-task, errors/confusion points, and user quotes.

### 5.3 Prototype functional results (measured)

The following checks were executed on the working prototype in this workspace:

| Check | Result | Evidence |
|---|---|---|
| Backend TypeScript compile (`npx tsc --noEmit` in `backend/`) | PASS | Exit code 0 |
| Frontend TypeScript compile (`npx tsc --noEmit` in `frontend/`) | PASS | Exit code 0 |
| Chat/offer regression script (`node frontend/testChat.mjs`) | 13/14 PASS (intermittent timeout) | One `decline ack` timed out in observed runs; decline persistence and notification event passed. |
| Delivery route fake-coordinate cleanup | PASS | Cleanup script reported `Cleaned 0 delivery route(s)`; route creation now stores null coordinates. |
| Rating default cleanup | PASS | User rating reset script: 6 users updated; `farmerRating` reset: 7 users updated. |
| Per-product review API smoke test | PASS | GET empty summary (`averageRating: null`), POST create/update, computed average & distribution, buyer-only role check (403 for farmer), rating range check (400), DELETE cleanup; no reviews remain in DB. |
| Farmer CRM endpoint + UI check | PASS | `GET /api/crm/customers` returned 1 buyer / 4 real orders / GHS 4,830 for the test farmer; search filter, >100-char query rejection (400) and customer role denial (403) verified; dashboard Customers tab rendered buyer profile and expandable order history with 0 console errors. |
| Frontend production build (`npm run build`) | PASS | Next.js 16.4.6 Turbopack compiled and generated all 47 static/dynamic pages. |
| Admin/platform settings sanity | Previously verified | Admin finance reads configured `platformFee` (5%?7%?5% test recorded in prior session notes). |

### 5.4 Objective-by-objective evaluation

| Objective | Evidence | Evaluation |
|---|---|---|
| Analyse market-access problems | Literature review + instruments | Achieved (secondary evidence complete; primary pending) |
| Specify requirements | Chapter 4 requirements tables | Achieved |
| Design architecture/data model/flows | Architecture diagram, schema, journeys | Achieved |
| Implement high-fidelity prototype | Running Next.js + Express + Prisma/MongoDB app | Achieved |
| Test and evaluate prototype | tsc checks, chat test, smoke checks, usability instrument | Partially achieved (technical checks done; user field test pending) |
| Document limitations/recommendations | Sections 1.6, 4.8, 5.6, Chapter 6 | Achieved |

### 5.5 Discussion

The prototype demonstrates that a role-based farm marketplace can be implemented with practical transaction workflows: listing, discovery, order creation, escrow ledger handling, route assignment, and messaging. This directly responds to the coordination problem identified in the literature.

A key design decision was honesty in system states. During hardening, several misleading UI claims were removed (fake payment-provider settlement claims, fabricated coordinates, default 5.0 ratings, invented ecosystem score, "live/real-time" wording where data is not live). This improved the credibility of the prototype and aligns with good engineering practice: a prototype should not claim capabilities it does not have.

The results also show the gap between a working prototype and a production deployment. Real payment integration, geocoding, identity verification, and field usability data are needed before real-world rollout.

### 5.6 Limitations

- No real MoMo/bank settlement API.
- No real GPS/geocoding; driver-reported locations only.
- No real KYC provider.
- No buyer-submitted reviews collected yet (the review system is implemented and live, with an honest "No reviews yet" state).
- Farmer customer records only include buyers with real orders on that farmer's listings; there is no imported CRM, external contact database, or predicted buyer credit/score.
- Primary fieldwork not yet executed (instruments provided).
- Chat regression has an intermittent ack timeout in test runs; core state changes still persisted in observed runs.

### 5.7 Summary

The FarmLink prototype meets the core technical objectives and provides verifiable implementation evidence. User-validation evidence is ready to collect using the provided instruments.

---

## Chapter 6: Conclusion and Recommendations

### 6.1 Conclusion

This project set out to design and prototype FarmLink, a web-based direct farm-to-buyer marketplace for Ghana. The implemented system demonstrates a credible end-to-end workflow for agricultural trading: farmers can list produce, buyers can discover and order products, payments can be modelled through a wallet escrow ledger, logistics routes can be assigned and updated, and users can communicate and raise disputes. Administrative controls support platform oversight.

The project contributes a practical, role-aware prototype and a documented engineering process. It also demonstrates the importance of truthful system communication?especially around payments, tracking, and trust signals?in digital platforms for agriculture.

### 6.2 Recommendations

1. **Integrate a real payment provider** (Mobile Money/bank) with server-side verification and reconciliation.
2. **Add geocoding/GPS** for pickup/dropoff and opt-in driver live location with consent.
3. **Pilot with real users** using the included questionnaire/interview/observation instruments and report measured outcomes.
4. **Strengthen review integrity** by tying review eligibility to verified payment settlement and adding moderation/reporting once a real payment provider is connected.
5. **Strengthen security and governance**: audit logs, dispute SLAs, privacy policy, and production KYC flow.
6. **Improve accessibility and localisation**: local languages, low-data mode, and USSD/SMS fallbacks for low-connectivity farmers.
7. **Evaluate performance and scalability** under realistic load and multi-region data.

### 6.3 Future work

- Native/mobile-first PWA enhancements.
- Real-time price data integration from verified sources.
- Cold-chain/logistics partner APIs.
- Recommendation and demand forecasting using real historical data.

---

## References (APA Style)

Abdul-Rahaman, A., & Abdulai, A. (2021). Mobile money adoption, input use, and farm output among smallholder rice farmers in Ghana. *Agribusiness, 38*(1), 236?255. https://doi.org/10.1002/agr.21721

Asravor, R. K., Boakye, A. N., & Essuman, J. (2021). Adoption and intensity of use of mobile money among smallholder farmers in rural Ghana. *Information Development, 38*(2), 204?217. https://doi.org/10.1177/0266666921999089

Morepje, M. T., Sithole, M. Z., Msweli, N. S., & Agholor, A. I. (2024). The influence of e-commerce platforms on sustainable agriculture practices among smallholder farmers in Sub-Saharan Africa. *Sustainability, 16*(15), 6496. https://doi.org/10.3390/su16156496

Nenguwo, N. (2015). Market information and extension services: Promoting safe vegetable production in Ghana. *International Journal of Vegetable Science*. https://doi.org/10.1080/19315260.2015.1044143 *(verify final bibliographic details on publisher page before submission).*

Osei-Kwarteng, M., Donkoh, S. A., & Owusu, G. (2017). Marketing margins and efficiency of the indigenous vegetable trade in Tamale, Ghana. *International Journal of Vegetable Science*. https://doi.org/10.1080/19315260.2017.1414833 *(verify final volume/issue/pages on publisher page before submission).*

Peprah, J. A., Oteng, C., & Sebu, J. (2020). Mobile money, output and welfare among smallholder farmers in Ghana. *SAGE Open, 10*(2). https://doi.org/10.1177/2158244020931114

Sugri, I., Abubakari, M., Owusu, R. K., & Bidzakin, J. K. (2021). Postharvest losses and mitigating technologies: Evidence from Upper East Region of Ghana. *Sustainable Futures, 3*, 100048. https://doi.org/10.1016/j.sftr.2021.100048

Wongnaa, C. A., Ankomah, E. D., Ojo, T. O., Abokyi, E., Sienso, G., & Awunyo-Vitor, D. (2023). Valuing postharvest losses among tomato smallholder farmers: Evidence from Ghana. *Cogent Food & Agriculture, 9*(1). https://doi.org/10.1080/23311932.2023.2187183

Our World in Data. (2026). *Employment in agriculture* [Data set]. World Bank / ILO modeled estimates (via Our World in Data). https://ourworldindata.org/grapher/employment-in-agriculture

AgroCenta. (n.d.). *AgroCenta: Digitising agricultural value chains*. https://agrocenta.com/

Esoko. (n.d.). *Esoko*. https://esoko.com/

Farmerline. (n.d.). *Farmerline*. https://farmerline.co/

> **Reference note:** Students must verify final APA punctuation/page/volume details against publisher pages before submission. The links/DOIs above were used as verification starting points. Replace any source you cannot access with one you can access and cite.

---

## Appendices

### Appendix A ? Farmer Questionnaire
See `research-instruments.md` (Instrument A).

### Appendix B ? Buyer Interview Guide
See `research-instruments.md` (Instrument B).

### Appendix C ? Observation / Usability Checklist
See `research-instruments.md` (Instrument C).

### Appendix D ? Prototype Screenshots
See `prototype-evidence.md` and `screenshots/` folder.

### Appendix E ? AI Use Disclosure
See `ai-disclosure.md`.

### Appendix F ? Implementation / Verification Log
See `implementation-log.md`.
