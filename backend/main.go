package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"math"
	"net/http"
	"os"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// loadEnv reads Neon's env vars written by `neon deploy` / `neon env pull`.
// Existing environment variables win; missing files are ignored.
func loadEnv() {
	for _, f := range []string{".env.local", "../.env.local", ".env", "../.env"} {
		_ = godotenv.Load(f)
	}
}

// newDBPool connects to Neon Postgres via the pooled DATABASE_URL
// (PgBouncer, "-pooler" host), which suits a long-running web server.
func newDBPool(ctx context.Context) (*pgxpool.Pool, error) {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return nil, errors.New("DATABASE_URL is not set (run `npx neon@latest env pull`)")
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	cfg.MaxConns = 5
	cfg.MaxConnIdleTime = 5 * time.Minute // let Neon scale to zero when idle
	return pgxpool.NewWithConfig(ctx, cfg)
}

// cashbackDisplay returns the cashback as an amount in cents when it is at
// least €1, otherwise as a whole percentage of priceCents (at least 1%).
// Returns (nil, nil) when there is no cashback.
func cashbackDisplay(cashbackCents, priceCents int) (*int, *int) {
	if cashbackCents <= 0 || priceCents <= 0 {
		return nil, nil
	}
	if cashbackCents >= 100 {
		return &cashbackCents, nil
	}
	pct := int(math.Round(float64(cashbackCents) * 100 / float64(priceCents)))
	if pct < 1 {
		pct = 1
	}
	return nil, &pct
}

func main() {
	loadEnv()

	pool, err := newDBPool(context.Background())
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()

	auth, err := newAuthService(pool)
	if err != nil {
		log.Fatalf("auth: %v", err)
	}

	mux := http.NewServeMux()

	mux.HandleFunc("POST /api/auth/register", auth.register)
	mux.HandleFunc("POST /api/auth/login", auth.login)
	mux.HandleFunc("POST /api/auth/logout", auth.logout)
	mux.HandleFunc("GET /api/auth/me", auth.me)
	mux.HandleFunc("GET /api/wishlist", auth.wishlist)
	mux.HandleFunc("GET /api/wishlist/ids", auth.wishlistIDs)
	mux.HandleFunc("PUT /api/wishlist/{id}", auth.setFavorite(true))
	mux.HandleFunc("DELETE /api/wishlist/{id}", auth.setFavorite(false))
	mux.HandleFunc("POST /api/cart/quote", auth.cartQuote)
	mux.HandleFunc("POST /api/checkout", auth.checkout)
	mux.HandleFunc("PUT /api/reviews/{id}/vote", auth.voteReview)
	mux.HandleFunc("GET /api/products/{id}/my-votes", auth.myReviewVotes)
	mux.HandleFunc("POST /api/products/{id}/reviews", auth.createReview)
	mux.HandleFunc("GET /api/products/{id}/my-review", auth.myReview)
	mux.HandleFunc("GET /api/orders", auth.orders)
	mux.HandleFunc("GET /api/orders/{id}", auth.orderDetail)
	mux.HandleFunc("GET /api/orders/{id}/items/{itemId}/keys", auth.orderItemKeys)

	mux.HandleFunc("GET /api/hello", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"message": "Hello, World!"})
	})

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	// Round-trips a query to Neon to prove the database connection works.
	mux.HandleFunc("GET /api/db", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		var (
			now      time.Time
			database string
			version  string
		)
		err := pool.QueryRow(ctx, "SELECT now(), current_database(), version()").Scan(&now, &database, &version)
		if err != nil {
			log.Printf("db query: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "error", "error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"status":     "ok",
			"database":   database,
			"serverTime": now,
			"version":    version,
		})
	})

	// Active homepage banners. Title comes from the linked product when the
	// link points at /product/{id}; it is null otherwise.
	mux.HandleFunc("GET /api/banners", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		rows, err := pool.Query(ctx, `
			SELECT b.id, b.link, b.image, p.name
			FROM banner b
			LEFT JOIN product p ON b.link = '/product/' || p.id
			WHERE b.active
			ORDER BY b.id`)
		if err != nil {
			log.Printf("banners query: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		defer rows.Close()

		type banner struct {
			ID    int64   `json:"id"`
			Link  string  `json:"link"`
			Image string  `json:"image"`
			Title *string `json:"title"`
		}
		banners := []banner{}
		for rows.Next() {
			var b banner
			if err := rows.Scan(&b.ID, &b.Link, &b.Image, &b.Title); err != nil {
				log.Printf("banners scan: %v", err)
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
				return
			}
			banners = append(banners, b)
		}
		if err := rows.Err(); err != nil {
			log.Printf("banners rows: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, banners)
	})

	// Homepage category row, in display order. icon is a key the frontend
	// maps to an SVG (see frontend/src/components/CategoryIcon.tsx).
	mux.HandleFunc("GET /api/categories", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		rows, err := pool.Query(ctx, `SELECT id, name, icon FROM category ORDER BY sort_order, id`)
		if err != nil {
			log.Printf("categories query: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		defer rows.Close()

		type category struct {
			ID   int64   `json:"id"`
			Name string  `json:"name"`
			Icon *string `json:"icon"`
		}
		categories := []category{}
		for rows.Next() {
			var c category
			if err := rows.Scan(&c.ID, &c.Name, &c.Icon); err != nil {
				log.Printf("categories scan: %v", err)
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
				return
			}
			categories = append(categories, c)
		}
		if err := rows.Err(); err != nil {
			log.Printf("categories rows: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, categories)
	})

	// Homepage product sections. Each card uses the product's cheapest offer
	// (sale price if it has one); oldPriceCents is set when that offer is on sale.
	//   featured    – products flagged featured, most bought first
	//   deals       – cheapest offer is on sale, biggest discount first
	//   bestsellers – most times_bought
	//   latest      – newest release_date
	sections := map[string]struct{ where, order string }{
		"featured":    {"p.featured", "p.times_bought DESC"},
		"deals":       {"o.sale_price_cents IS NOT NULL", "(o.price_cents - o.sale_price_cents)::float / o.price_cents DESC, p.times_bought DESC"},
		"bestsellers": {"true", "p.times_bought DESC"},
		"latest":      {"p.release_date IS NOT NULL", "p.release_date DESC"},
	}

	mux.HandleFunc("GET /api/products", func(w http.ResponseWriter, r *http.Request) {
		sec, ok := sections[r.URL.Query().Get("section")]
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "section must be one of: featured, deals, bestsellers, latest"})
			return
		}
		limit := 12
		if s := r.URL.Query().Get("limit"); s != "" {
			n, err := strconv.Atoi(s)
			if err != nil || n < 1 || n > 50 {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": "limit must be 1-50"})
				return
			}
			limit = n
		}

		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		// where/order come from the fixed map above, never from the request.
		rows, err := pool.Query(ctx, productCardSelect+`
			WHERE `+sec.where+`
			ORDER BY `+sec.order+`, p.id
			LIMIT $1`, limit)
		if err != nil {
			log.Printf("products query: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		products, err := scanProductCards(rows)
		if err != nil {
			log.Printf("products scan: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, products)
	})

	// Product page: everything about one product, and products like it.
	mux.HandleFunc("GET /api/products/{id}", productDetailHandler(pool))
	mux.HandleFunc("GET /api/products/{id}/similar", similarProductsHandler(pool))

	// Header search: product names, typo tolerant (pg_trgm).
	mux.HandleFunc("GET /api/search", searchHandler(pool))

	// Store page: filtered, sorted, paginated listing with facet counts.
	mux.HandleFunc("GET /api/store", storeHandler(pool))

	// Genres with how many products are in each, most products first.
	mux.HandleFunc("GET /api/genres", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		rows, err := pool.Query(ctx, `
			SELECT g.id, g.name, g.icon, count(pg.product_id) AS product_count
			FROM genre g
			LEFT JOIN product_genre pg ON pg.genre_id = g.id
			GROUP BY g.id
			ORDER BY product_count DESC, g.name`)
		if err != nil {
			log.Printf("genres query: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		defer rows.Close()

		type genre struct {
			ID           int64   `json:"id"`
			Name         string  `json:"name"`
			Icon         *string `json:"icon"`
			ProductCount int64   `json:"productCount"`
		}
		genres := []genre{}
		for rows.Next() {
			var g genre
			if err := rows.Scan(&g.ID, &g.Name, &g.Icon, &g.ProductCount); err != nil {
				log.Printf("genres scan: %v", err)
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
				return
			}
			genres = append(genres, g)
		}
		if err := rows.Err(); err != nil {
			log.Printf("genres rows: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, genres)
	})

	// In production the same server also hosts the built frontend.
	if dir := os.Getenv("STATIC_DIR"); dir != "" {
		mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
		})
		mux.Handle("/", spaHandler(dir))
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("backend listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
