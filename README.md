# Vexora

**Live demo: https://vexora-0es0.onrender.com/**

Demo game-key storefront built as an internship project. The look and flows are modelled on eneba.com, but there are no real logos or trademarks: the brand "Vexora", sellers, prices and keys are all made up. Game names, covers and descriptions come from the [RAWG](https://rawg.io/apidocs) API.

> The demo runs on Render's free plan, so it sleeps when idle. The first visit after a quiet spell can take 30–60 seconds.
> Demo account: `demo@example.com` / `password123` (or register your own).

## Features

- **Home page**: hero banners, category row, product rails and genre sections, all from the database.
- **Store** (`/store`): SQL-backed filtering by product type, platform, genre, OS, region and price, with live facet counts. Sorting, paging, and active filters shown as chips that you can expand to adjust or clear.
- **Search**: typo-tolerant search in the header (Postgres `pg_trgm`) with a quick-results dropdown.
- **Product page**: gallery, offers from several sellers, cashback, system requirements, reviews with per-aspect ratings, helpful/not helpful votes, and writing your own review.
- **Accounts**: registration and login (argon2id password hashes, JWT sessions that are revoked on logout), favorites/wishlist, order history and the license keys you bought.
- **Cart and checkout**: cart with server-side price and stock checks, then a demo payment step (no real payments). Paid orders are given unsold license keys.

## Tech stack

| Part      | Tech |
|-----------|------|
| Frontend  | React 19, React Router 7, TypeScript, Vite; hand-written CSS (`frontend/src/styles/eneba-style.css`) |
| Backend   | Go (`net/http`), `pgx/v5`, `golang-jwt`, `x/crypto/argon2` |
| Database  | [Neon](https://neon.tech) serverless Postgres (`pg_trgm`, `citext`) |
| Hosting   | [Render](https://render.com) free web service, one Docker container |

```
backend/    Go HTTP API (port 8081 locally); in production it also serves the built frontend
frontend/   Vite + React app (port 5173 locally)
db/         schema, seed data, migrations, RAWG import script
Dockerfile  production image (builds the frontend, then the Go binary)
render.yaml Render Blueprint
```

## Running locally

Requirements: Go 1.26+, Node 24+, and a Postgres database (a free Neon project works). `psql` and Python 3 are only needed to set up the database.

### 1. Environment

Create `.env.local` in the repo root (gitignored). The backend loads it automatically.

```sh
DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require     # pooled connection, used by the app
DATABASE_URL_UNPOOLED=postgresql://.../neondb?sslmode=require      # direct connection, for psql scripts
JWT_SECRET=<long random string>                                   # e.g. openssl rand -hex 32
RAWG_KEY=<rawg.io API key>                                         # only to regenerate db/products.sql
```

With the Neon CLI you can get the database values pulled in for you:

```sh
npx neon@latest login      # once
npx neon@latest deploy     # applies neon.ts and writes env vars to .env.local
npx neon@latest env pull   # refresh env vars only
```

### 2. Database

Run these from the repo root. `schema.sql` **drops and recreates** the `public` schema, so only use it on a database you're happy to wipe.

```sh
psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/schema.sql
psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/seed.sql        # lookups, sellers, offers, demo user; includes db/products.sql
for f in db/migrations/*.sql; do psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f "$f"; done
psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/demo_orders.sql # optional: order history for the demo user
```

The migrations can be run again safely. `db/products.sql` is committed. To regenerate it from RAWG, run `python3 db/fetch_rawg.py [count]` (default 200, uses `RAWG_KEY`).

### 3. Start

```sh
# terminal 1: API on :8081
cd backend && go run .

# terminal 2: frontend on :5173
cd frontend && npm install && npm run dev
```

Open http://localhost:5173. Vite forwards `/api/*` to the Go backend. The footer shows whether the API and database are reachable (`API: Hello, World! · DB: connected (neondb)`).

### Tests and checks

```sh
cd backend && go test ./... && go vet ./...
cd frontend && npm run lint && npx tsc -b
```

## Building for production

The frontend is compiled to static files, and the Go server serves them next to the API whenever `STATIC_DIR` is set. Paths that aren't files fall back to `index.html` so client-side routes work on reload, and hashed `/assets/*` files are cached for a year.

### Without Docker

```sh
cd frontend && npm ci && npm run build                 # -> frontend/dist
cd ../backend && CGO_ENABLED=0 go build -o bin/server .
STATIC_DIR=../frontend/dist PORT=8080 ./bin/server     # http://localhost:8080
```

### With Docker

```sh
docker build -t vexora .
docker run --env-file <file with DATABASE_URL and JWT_SECRET> -p 8080:8080 vexora
```

Docker's `--env-file` keeps quotes literally, so write the values without quotes.

## Deploying (Render, free plan)

1. On Render: **New → Blueprint**, pick this GitHub repo. It reads `render.yaml`: one free Docker web service with health check `/api/health`.
2. Enter the two secrets it asks for: `DATABASE_URL` (the pooled Neon string, no quotes) and `JWT_SECRET`.
3. Deploy. Every push to `master` redeploys automatically.

## Frontend layout

| Route                 | Page |
|-----------------------|------|
| `/`                   | `src/pages/HomePage.tsx` |
| `/store`              | `src/pages/StorePage.tsx` |
| `/wishlist`           | `src/pages/StorePage.tsx` (favorites variant) |
| `/product/:id`        | `src/pages/ProductPage.tsx` |
| `/product/:id/review` | `src/pages/ReviewPage.tsx` |
| `/checkout`           | `src/pages/CartPage.tsx` |
| `/checkout/payment`   | `src/pages/PaymentPage.tsx` |
| `/orders`, `/orders/:id` | `src/pages/OrdersPage.tsx`, `src/pages/OrderDetailPage.tsx` |
| `/login`, `/registration` | `src/pages/AuthPage.tsx` |

- Design tokens are CSS variables at the top of `src/styles/eneba-style.css`.
- Unbuilt features (seller pages, support, legal pages, newsletter, …) are marked with `PLACEHOLDER` comments: `grep -rn PLACEHOLDER frontend/src`.
