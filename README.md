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
