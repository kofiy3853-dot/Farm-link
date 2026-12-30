# FarmLink

An agricultural marketplace that connects farmers directly with buyers, logistics providers and admins.
Farmers list produce, buyers order it (with escrow-backed payments), logistics providers manage delivery
routes and warehouses, and everyone can chat in real time. Market intelligence and an AI assistant are
powered by live data and OpenRouter AI.

---

## Stack

| Side | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Zustand, Axios, Socket.io, Leaflet, Recharts |
| Backend | Node.js 20, Express 5, TypeScript (ESM), Zod, JWT, bcrypt, Multer + Cloudinary, Winston |
| Data | MongoDB (Prisma 6) — **must run as a replica set** for transactions |
| Jobs / AI | node-cron news fetcher, OpenRouter AI |
| Deploy | Render (`render.yaml`) |

**Roles:** `FARMER`, `CUSTOMER`, `ADMIN`, `LOGISTICS`.

---

## Repository structure

```
FarmLink/
├── backend/     Express API + Prisma schema + seed scripts
├── frontend/    Next.js application
├── docs/        Architecture, data model and flow documentation
└── render.yaml  Render deployment definition
```

---

## Documentation

- **[Architecture](docs/ARCHITECTURE.md)** — system context, layers, middleware pipeline, security,
  real-time design, deployment, design decisions and known gaps.
- **[Data model](docs/DATA_MODEL.md)** — Prisma models, relationships, invariants and index strategy.
- **[Key flows](docs/KEY_FLOWS.md)** — registration, listing, ordering, status transitions, chat and AI.

> `backend/API_DOCUMENTATION.md` and `Think/farmlink_analysis.md` describe an older PostgreSQL/Redux
> design and are kept for historical reference only.

---

## Quick start

### Prerequisites

- Node.js 20+
- MongoDB running as a **replica set** (local `rs0` or MongoDB Atlas)
- Cloudinary credentials (for media uploads)
- OpenRouter API key (optional, for the AI assistant)

### Backend

```powershell
cd backend
npm install
# create .env (see below)
npx prisma generate
npm run dev          # http://localhost:5000
```

Verify with `GET http://localhost:5000/health`.

### Frontend

```powershell
cd frontend
npm install
npm run dev          # http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in `frontend/.env.local` (the default already points
there). The socket URL is derived from it automatically.

### Production build

```powershell
cd backend
npm run build        # prisma generate && tsc
npm start            # node dist/server.js
```

---

## Backend environment variables

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=mongodb://localhost:27017/farmlink?replicaSet=rs0
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

OPENROUTER_API_KEY=
OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free

DEMO_MODE=true
NEWS_FETCH_ENABLED=true
LOG_LEVEL=info
```

`config/env.ts` validates all of these at startup and refuses insecure JWT secrets. In production,
`FRONTEND_URL` is mandatory, and `DEMO_MODE` / `NEWS_FETCH_ENABLED` default to `false`.

### Seed scripts

```powershell
cd backend
npx tsx seedAdmin.ts   # admin account (requires SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
npx tsx seedData.ts    # demo data — refuses to run when NODE_ENV=production
```

---

## API surface

All routes are mounted under `/api` except `/health`.

| Prefix | Domain |
|---|---|
| `/api/auth` | Register, login |
| `/api/products` | Marketplace listings and farmer CRUD |
| `/api/orders` | Quotes, orders, status, cancellation |
| `/api/chat` | Conversations and messages |
| `/api/notifications` | User inbox |
| `/api/users` | Profiles and analytics |
| `/api/wallet` | Balances and escrow |
| `/api/disputes` | Order disputes |
| `/api/logistics`, `/api/vehicles`, `/api/warehouses` | Delivery and storage |
| `/api/insights` | Market data, forecasts, AI chat |
| `/api/agric-news` | News feed |
| `/api/admin` | Moderation and platform stats |

Responses are JSON with a `success` flag. Errors include a stable machine-readable `code`.
See the [architecture doc](docs/ARCHITECTURE.md#36-error-handling) for the full mapping.
