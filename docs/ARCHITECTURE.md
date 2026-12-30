# FarmLink — Architecture

> **Authoritative architecture reference.** Derived from a direct code review of `backend/` and `frontend/`.
> Older documents — `backend/API_DOCUMENTATION.md` and `Think/farmlink_analysis.md.resolved` — describe an
> earlier design (PostgreSQL, Redux, Next.js 14) and are **not** authoritative for the current codebase.

---

## 1. System context

FarmLink is an agricultural marketplace connecting four actor types: **farmers**, **buyers/customers**,
**logistics providers** and **admins**. It is a two-tier web application with a real-time channel mounted
on the *same HTTP server* as the REST API.

```mermaid
flowchart LR
    Browser["Browser<br/>Next.js 16 (App Router)"]
    API["FarmLink API<br/>Express 5 + TypeScript"]
    DB[("MongoDB<br/>replica set")]
    Cloud["Cloudinary<br/>images + video"]
    AI["OpenRouter API<br/>AI assistant"]
    Logs[("Winston logs<br/>./logs")]

    Browser -- "REST / JSON :5000/api" --> API
    Browser -- "WebSocket :5000" --> API
    API --> DB
    API --> Cloud
    API --> AI
    API --> Logs
```

### Technology stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript | App Router, Turbopack |
| UI | Tailwind CSS, Lucide icons, Leaflet maps, Recharts | Dark "premium marketplace" theme |
| Client state | Zustand | Auth state only; server data fetched per page |
| HTTP client | Axios | Token injection + 401 redirect interceptor |
| Real-time | Socket.io client 4.8 | Lazy token in `auth` callback |
| Backend | Node.js 20, Express 5, TypeScript (ESM) | `type: module`, `.js` import suffixes |
| Database | MongoDB + Prisma 6 | Replica set required for transactions |
| Auth | JWT (HS256) + bcrypt | Payload `{ id, role }`, issuer/audience pinned |
| Validation | Zod 4 | Body / query / params middleware factories |
| Uploads | Multer (disk) → Cloudinary | 25 MB/file, 6 files/request max |
| Logging | Winston | Per-request timing + error logs |
| Jobs / AI | node-cron, OpenRouter AI | News fetcher, ASK FARM AI assistant |
| Deployment | Render (`render.yaml`) | Single backend web service |

---

## 2. Repository layout

```
FarmLink/
├── backend/
│   ├── src/
│   │   ├── server.ts            # process entry point
│   │   ├── app.ts               # Express application assembly
│   │   ├── config/              # env, prisma, logger, cloudinary, db (legacy)
│   │   ├── middlewares/         # auth, RBAC, validation, upload, rate limit, errors
│   │   ├── routes/              # health check
│   │   ├── modules/             # vertical feature slices (14 modules)
│   │   ├── domain/              # pure business rules — no DB/env imports
│   │   ├── socket/              # Socket.io server + room helpers
│   │   ├── types/               # Express type augmentation
│   │   └── utils/               # AppError, jwt, money, pagination, response, validators
│   ├── prisma/schema.prisma     # MongoDB data model
│   ├── seedAdmin.ts             # admin bootstrap (prod-safe)
│   ├── seedData.ts              # demo data (refuses to run in production)
│   └── API_DOCUMENTATION.md     # ⚠ outdated, see header
├── frontend/
│   ├── app/                     # Next.js App Router pages (~25 routes)
│   ├── components/              # shared UI + analytics + assistant
│   ├── lib/                     # api.ts, store.ts, socket.ts
│   └── public/                  # static assets
├── docs/                        # ← this documentation set
└── render.yaml                  # Render deploy configuration
```

---

## 3. Backend architecture

### 3.1 Layering

The backend uses a **layered architecture within vertical feature modules**. Dependencies point downward only:

```
┌──────────────────────────────────────────────────────────┐
│ server.ts     HTTP server · Socket.io · startup checks   │
├──────────────────────────────────────────────────────────┤
│ app.ts        Helmet · CORS · parsing · logging · limits  │
├──────────────────────────────────────────────────────────┤
│ middlewares   authenticate → requireRole → validate      │
├──────────────────────────────────────────────────────────┤
│ routes        URL → controller mapping (thin)            │
├──────────────────────────────────────────────────────────┤
│ controllers   req/res glue: call service, send response  │
├──────────────────────────────────────────────────────────┤
│ services      business logic · Prisma · transactions     │
├──────────────────────────────────────────────────────────┤
│ domain/       PURE rules: pricing, order state machine   │
├──────────────────────────────────────────────────────────┤
│ Prisma Client → MongoDB                                  │
└──────────────────────────────────────────────────────────┘
```

**Enforced conventions**
- Controllers do not query Prisma directly — services do.
- `domain/` imports neither Prisma nor `env`, so rules are unit-testable without infrastructure.
- Services derive user identity from the JWT (`currentUser(req)`), never from client-supplied IDs.
- Notifications and socket emits are wrapped in `catch`/`notifySafely` helpers so a failed side-effect
  never rolls back or breaks a primary operation.

### 3.2 Startup sequence (`server.ts`)

1. `config/env.ts` is imported **first** — `dotenv.config()` runs before any module that reads `process.env`.
2. Configuration validates required values (see §3.7). Invalid config throws at boot rather than at request time.
3. `http.createServer(app)` and `initSocket(server)` attach Socket.io to the same port.
4. `verifyDatabaseTopology()` runs `hello`; if `setName` is absent it warns in dev and **exits in production**,
   because Prisma transactions need a replica set.
5. The news scheduler starts only when `NODE_ENV !== test` and `NEWS_FETCH_ENABLED=true`.
6. Server listens on `env.port` (default 5000).
7. `SIGTERM`/`SIGINT` → stop accepting connections, disconnect Prisma, force-exit after 10 s.
   `unhandledRejection` is logged.

### 3.3 Middleware pipeline (`app.ts`)

| # | Middleware | Purpose |
|---|---|---|
| 1 | `trust proxy = 1` | Correct client IP behind Render's reverse proxy (rate limiting) |
| 2 | `app.disable('x-powered-by')` | Fingerprint reduction |
| 3 | `helmet()` | Security headers |
| 4 | `cors(corsOptions)` | Allow-list from `FRONTEND_URL`; private LAN origins only outside production |
| 5 | `express.json` / `urlencoded` | 1 MB limit; uploads handled separately by Multer |
| 6 | Request timing logger | `METHOD URL STATUS duration` on `res.finish` |
| 7 | `apiLimiter` | 300 req / 15 min globally |
| 8 | Route modules | `/health`, then 14 `/api/*` routers |
| 9 | `notFoundHandler` → `errorHandler` | 404 fallback and centralised error mapping |

Additional per-route limiters: `authLimiter` (10/15 min, skips successful requests), `strictLimiter`
(30/hour for uploads and wallet), `aiLimiter` (30/hour for signed-in users, 10/hour for guests on AI chat calls).

### 3.4 Feature modules

| Module | Responsibility |
|---|---|
| `auth` | Register, login, token issuance; ADMIN not self-assignable |
| `products` | Marketplace listings, farmer CRUD, media upload, filtering |
| `orders` | Quotes, creation with stock reservation, escrow, status transitions |
| `chat` | Conversations, message history, price offers/contracts |
| `notifications` | Per-user inbox, mark-read, delete |
| `users` | Profiles (farmer/buyer/logistics extensions), analytics, directory |
| `wallet` | Balances, escrow hold/release, transaction ledger |
| `disputes` | Raise/review/resolve order disputes |
| `logistics` | Delivery routes, driver assignment, status updates |
| `vehicles` | Fleet registry for logistics providers |
| `warehouses` | Storage facilities and bulk inventory |
| `insights` | Market trends, heatmap, forecasts, ASK FARM AI assistant (OpenRouter) |
| `agric-news` | News aggregation with scheduled fetcher |
| `admin` | Platform stats, user/product moderation, compliance |

### 3.5 Request lifecycle (example: `POST /api/products`)

```mermaid
sequenceDiagram
    participant C as Client
    participant M as Middleware chain
    participant R as productRoutes
    participant Ctrl as ProductController
    participant S as ProductService
    participant Cloud as Cloudinary
    participant DB as MongoDB

    C->>M: POST /api/products + JWT + multipart
    M->>M: apiLimiter → authenticate → requireRole(FARMER)
    M->>M: strictLimiter → Multer (temp files) → Zod validate
    M->>R: req.body parsed, req.files present, req.user set
    R->>Ctrl: create(req, res)
    Ctrl->>S: createProduct(currentUser(req), input, media)
    S->>Cloud: upload images + video
    Cloud-->>S: secure URLs
    S->>S: cleanupFiles(temp paths) in finally
    S->>DB: prisma.product.create(with URLs)
    DB-->>S: Product
    S-->>Ctrl: Product
    Ctrl-->>C: 201 { success, data }
```

> Route ordering matters: static paths (`/`, `/mine`) are declared **before** `/:id` so Express does not
> interpret `"mine"` as an ObjectId.

### 3.6 Error handling

All errors flow to `src/middlewares/errorHandler.ts`, which maps them to a stable shape:

| Source | HTTP | Code |
|---|---|---|
| Malformed JSON / `SyntaxError` | 400 | `INVALID_JSON` |
| `ZodError` | 400 | `VALIDATION_ERROR` (+ `details[]`) |
| Multer `LIMIT_FILE_SIZE` | 413 | `UPLOAD_ERROR` |
| `AppError` subclasses | as thrown | as thrown |
| Prisma `P2002` (unique) | 409 | `DUPLICATE` |
| Prisma `P2025` (missing) | 404 | `NOT_FOUND` |
| Prisma `P2003` (relation) | 400 | `RELATION_ERROR` |
| Prisma `P2031` (no replica set) | 503 | `DB_REPLICA_SET_REQUIRED` |
| Anything else | 500 | `INTERNAL_ERROR` |

Validation details and stack traces are suppressed in production.

> ⚠ **Two response envelopes coexist.** `utils/response.ts` produces
> `{ success, data, error: { code, message } }`, while most controllers and the global handler produce
> `{ success, data }` / `{ success: false, error: "message", code }`. See §11.

### 3.7 Configuration

`config/env.ts` is the single source of truth. It trims values, fails on missing required keys, and applies
production-specific safety rules:

| Variable | Behaviour |
|---|---|
| `JWT_SECRET` | Required; min 16 chars; known placeholders rejected |
| `DATABASE_URL` | Required (MongoDB connection string) |
| `FRONTEND_URL` | Required in production; comma-separated CORS allow-list |
| `JWT_EXPIRES_IN`, `JWT_ISSUER`, `JWT_AUDIENCE` | Default `7d` / `farmlink` / `farmlink-app` |
| `DEMO_MODE` | Defaults to `false` in production |
| `NEWS_FETCH_ENABLED` | Defaults to `false` in production |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Optional AI assistant (OpenRouter) |
| `CLOUDINARY_*` | Media storage |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Admin bootstrap |
| `PORT`, `NODE_ENV`, `LOG_LEVEL` | Runtime knobs |

---

## 4. Domain layer (`src/domain/orders.ts`)

Pure functions, deliberately free of infrastructure dependencies.

### Server-side pricing
- Delivery rate: **50 GHS/MT** same region, **150 GHS/MT** cross-region.
- Partner multipliers: FarmLink Fleet `1.2`, Third-Party Transporter `0.9`, Self-Pickup `0`.
- `calculateOrderTotal()` adds produce value + delivery and rounds **once** via `roundMoney()`.
- The client never submits a price; it submits a quote request and the server computes it.

### Payment normalisation
`ESCROW_BANK`, `ESCROW-BANK`, `BANK`, `escrow` → `ESCROW`; `MOMO_PAY`, `MOBILE_MONEY`, `momo` → `MOMO`.

### Order state machine

| Actor | Allowed transitions |
|---|---|
| Farmer | pending→processing/cancelled, processing→packed/shipped/cancelled, packed→shipped/cancelled, shipped→delivered, delivered→completed, disputed→completed/cancelled |
| Customer | pending/processing→cancelled, shipped/delivered→completed, any non-cancelled→disputed |
| Admin | Any transition |

`completed` and `cancelled` are terminal.

---

## 5. Data access

- Prisma schema uses `provider = "mongodb"` with `@db.ObjectId` IDs.
- Indexes are declared on hot paths: `role`, `farmerId`, `[category, region]`, `[status]`, `[chatId, createdAt]`, `[userId, isRead]`, etc.
- **MongoDB must run as a replica set** for Prisma transactions. Startup and error handling both surface this clearly.
- Concurrency control: `updateMany({ where: { availableQuantity: { gte: quantity } }, data: { decrement } })`
  inside a transaction, then check `count === 1` — an atomic reservation that prevents overselling.
- Full model reference: [DATA_MODEL.md](DATA_MODEL.md).

---

## 6. Security architecture

| Control | Implementation | Location |
|---|---|---|
| Password storage | bcrypt hash, never plaintext | `utils/password.ts` |
| User enumeration | Same error for unknown email and wrong password | `authService.login` |
| Token integrity | HS256, issuer + audience pinned, algorithm allow-list | `utils/jwt.ts` |
| Token validation | Secret length and placeholder checks at boot | `config/env.ts` |
| RBAC | `authenticate` → `requireRole([...])` / `isAdmin` | `middlewares/authMiddleware.ts` |
| Privilege escalation | ADMIN excluded from self-registration | `authService.register` |
| Ownership | IDs derived from JWT via `currentUser(req)` | services |
| Transport | Helmet, strict CORS allow-list, `trust proxy` | `app.ts` |
| Brute force | Tiered rate limiters | `rateLimitMiddleware.ts` |
| Upload safety | MIME allow-list, size/count caps, random filenames | `uploadMiddleware.ts` |
| Socket auth | JWT on handshake; room joins verified against DB ownership | `socket/index.ts` |
| Info leakage | Error details and DB messages suppressed in production | `errorHandler.ts`, `health.ts` |

**Known trade-off:** the browser stores the JWT in `localStorage` (`lib/store.ts`). This is simple and works
with the socket handshake, but is XSS-exposable; httpOnly cookies would be stronger at the cost of a more
complex auth flow.

---

## 7. Real-time architecture

`socket/index.ts` initialises a `Server` on the existing HTTP server.

**Authentication:** `io.use()` reads the token from `handshake.auth.token` or `Authorization`, verifies it,
and attaches `{ id, role }` to `socket.data`. The legacy `register` event joins the user's own room only —
identity is never taken from client input.

**Room conventions**

| Room | Purpose |
|---|---|
| `user:<userId>` | Direct notifications, order/chat alerts |
| `order:<orderId>` | Buyer + farmer + admin order updates |
| `chat:<chatId>` | Message thread |

**Events**

| Direction | Event | Meaning |
|---|---|---|
| Client → Server | `joinRoom` | Subscribe to an order (ownership checked) |
| Client → Server | `join_chat` | Subscribe to a chat (ownership checked) |
| Client → Server | `send_message` | Persist + broadcast a message |
| Server → Client | `receive_message` | New message in chat room |
| Server → Client | `notification` | Inbox update in user room |

**Helpers:** `emitToUser`, `emitToOrder`, `emitToChat`, `getIO`. Services use safe wrappers so a missing
socket server never breaks a REST request.

---

## 8. Frontend architecture

- **Routing:** Next.js App Router with folders per role — `dashboard/` (farmer), `buyer-dashboard/`,
  `buyers/`, `logistics-dashboard/`, `warehouse-dashboard/`, `admin/`, plus marketplace, checkout, orders,
  chat/messages, wallet, disputes, agric-news, tools and auth pages. Role-oriented UI lives in the route
  structure; enforcement lives on the backend.
- **Layout:** `app/layout.tsx` mounts `Navbar`, page content and the global `NanaAssistant` widget.
- **State:** `lib/store.ts` is a small Zustand store (`user`, `isAuthenticated`, `isLoading`, `login`,
  `logout`, `initAuth`) mirrored to `localStorage`.
- **API client:** `lib/api.ts` sets `NEXT_PUBLIC_API_URL` (default `http://localhost:5000/api`), injects
  `Authorization: Bearer <token>`, and on `401` (except login/register) clears state and redirects.
- **Socket client:** `lib/socket.ts` creates one lazy, non-auto-connecting socket; reconnect callbacks read
  the current token from storage.
- **Shared components:** `Navbar`, `AdminSidebar`, `NotificationBell`, `DeliveryMap` (Leaflet), a Recharts
  `RegionalHeatmapCore`, and `NanaAssistant` (branded **ASK FARM AI**, posts to `/api/insights/chat`).
- **Images:** `next.config.ts` allows `res.cloudinary.com` as a remote image host.

End-to-end flow examples: [KEY_FLOWS.md](KEY_FLOWS.md).

---

## 9. Deployment

`render.yaml` defines one Render web service:

```
buildCommand:  npm install && npm run build   # build runs `prisma generate && tsc`
startCommand:  node dist/server.js
healthCheckPath: /health
```

`/health` performs a cheap indexed lookup (`prisma.user.findFirst`) and returns `200 { database: "connected" }`
or `503 { database: "disconnected" }` without leaking driver messages.

Production safeguards in config: required `FRONTEND_URL`, generated `JWT_SECRET`, `DEMO_MODE=false`,
`NEWS_FETCH_ENABLED=false`, and a hard failure if MongoDB is not a replica set.

---

## 10. Design decisions & trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| Vertical feature modules | Easy to locate code per domain | Some duplication across modules |
| Pure `domain/` layer | Testable business rules, no infrastructure | Small extra indirection |
| Same server for REST + Socket.io | Shared auth config and deployment | Couples scaling of both channels |
| Prisma over raw MongoDB driver | Typed queries and migrations-free schema | Replica set required for transactions |
| Transactions for orders | Atomic stock + escrow + route | MongoDB topology constraint |
| Server-computed pricing | Prevents client price tampering | Quote round-trip needed in checkout |
| JWT in localStorage | Simple across REST and WebSocket | XSS exposure; no server-side revocation |
| Structured env validation | Fail fast, no silent insecure defaults | More boot-time configuration |

---

## 11. Known gaps & technical debt

1. **No automated tests.** No `*.test.*` files and no test script in either `package.json`. The pure domain
   layer is specifically designed for testing but currently has none. Highest-value starting point.
2. **Two response envelopes.** `utils/response.ts` (`error: { code, message }`) differs from the global
   handler and most controllers (`error: "message", code`). Frontend consumers must handle both.
3. **Stale documentation.** `API_DOCUMENTATION.md` still claims PostgreSQL, `{ userId, role }` tokens,
   15 m–1 h expiry and refresh tokens, and schemas with a `body:` wrapper — none of which match the code.
4. **Stale seed script.** `seedData.ts` writes `imageUrl` on `Product`, but the schema field is `imageUrls`.
5. **Duplicate config.** `config/db.ts` coexists with `config/prisma.ts`, likely a legacy SQL-era artifact.
6. **Naming mismatch.** The component file is `NanaAssistant.tsx` but the UI brand is "ASK FARM AI".
7. **No refresh/revocation.** A stolen token stays valid until expiry; logout is client-side only.
8. **Socket scale-out.** In-memory rooms work on one instance; multiple instances would need a Redis adapter.
9. **Frontend README** is still the untouched `create-next-app` template.

---

## 12. Where to make a change

| Task | Start here |
|---|---|
| Add an API endpoint | `backend/src/modules/<feature>/` → routes → controller → service |
| Change an order rule | `backend/src/domain/orders.ts` (then check `orderService.ts`) |
| Change validation | `backend/src/utils/validators.ts` + `middlewares/validationMiddleware.ts` |
| Add a database field | `backend/prisma/schema.prisma` → regenerate client → update services |
| Change error responses | `middlewares/errorHandler.ts` **and** `utils/response.ts` |
| Add a real-time event | `backend/src/socket/index.ts` + `frontend/lib/socket.ts` |
| Add a page | `frontend/app/<route>/page.tsx`, components in `frontend/components/` |
| Change auth/session | `config/env.ts`, `utils/jwt.ts`, `frontend/lib/store.ts`, `frontend/lib/api.ts` |
