# eneba

Demo game-key storefront. The visual style is modelled on eneba.com, but there are no logos or trademarks; the brand "Vexora" and all products are made up.

- `backend/` — Go HTTP API (standard library only), port 8081 (change it with `PORT`)
- `frontend/` — Vite + React + TypeScript, port 5173

## Run

```sh
# terminal 1
cd backend && go run .

# terminal 2
cd frontend && npm run dev
```

Open http://localhost:5173. Vite forwards `/api/*` requests to the Go backend.

## Database (Neon Postgres)

The Go backend connects to Neon Postgres with `pgx/v5` (`pgxpool`) using the pooled `DATABASE_URL`.
Connection settings live in `.env.local` (gitignored), written by the Neon CLI:

```sh
npx neon@latest login      # once
npx neon@latest deploy     # applies neon.ts and pulls env vars into .env.local
npx neon@latest env pull   # refresh env vars only
```

`GET /api/db` runs a query against Neon; the site footer shows the result (`DB: connected (neondb)`).
The backend won't start without `DATABASE_URL`.

## Frontend layout

| Route            | File                              |
|------------------|-----------------------------------|
| `/`              | `src/pages/HomePage.tsx`          |
| `/store`         | `src/pages/StorePage.tsx`         |
| `/product/:id`   | `src/pages/ProductPage.tsx`       |
| `/checkout`      | `src/pages/CheckoutPage.tsx`      |

- Styles: `src/styles/eneba-style.css` (design tokens are CSS variables at the top)
- Mock data: `src/data/products.ts`
- Unbuilt features are marked with `PLACEHOLDER` comments (`grep -rn PLACEHOLDER frontend/src`).

## Deploy (Render, free plan)

One Docker service: the Go API also serves the built frontend (`STATIC_DIR`), so the site and `/api` share an origin.

1. On [Render](https://render.com): **New → Blueprint**, pick this GitHub repo (it reads `render.yaml`).
2. Fill in the two secrets it asks for:
   - `DATABASE_URL` — Neon's pooled connection string (same as in `.env.local`)
   - `JWT_SECRET` — any long random string (`openssl rand -hex 32`)
3. Deploy. Pushes to `master` redeploy automatically.

Free services sleep after ~15 minutes idle; the first request after that takes ~30–60 s.

Test the production image locally: `docker build -t vexora . && docker run --env-file <env> -p 8080:8080 vexora`.
