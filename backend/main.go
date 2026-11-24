package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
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

func main() {
	loadEnv()

	pool, err := newDBPool(context.Background())
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()

	mux := http.NewServeMux()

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

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("backend listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
