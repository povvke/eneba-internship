package main

import (
	"context"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Minimum pg_trgm word_similarity for a typo match. Measured on the catalogue:
// 0.4 catches "witcer", "skyrm", "fallot", "cyberpnk" and the transposed
// "wticher" (0.40), while unrelated input like "xyzzy" stays below 0.2.
const searchSimilarity = 0.4

// escapeLike escapes ILIKE wildcards so user input is matched literally.
func escapeLike(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}

type searchResponse struct {
	Query   string        `json:"query"`
	Total   int           `json:"total"`
	Results []productCard `json:"results"`
}

// searchHandler: GET /api/search?q=…&limit=… — product names only.
// Substring matches rank first, then typo-tolerant pg_trgm matches by
// similarity, then bestsellers.
func searchHandler(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		q := strings.Join(strings.Fields(r.URL.Query().Get("q")), " ")
		if utf8.RuneCountInString(q) > 100 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "query too long"})
			return
		}
		limit := 6
		if s := r.URL.Query().Get("limit"); s != "" {
			n, err := strconv.Atoi(s)
			if err != nil || n < 1 || n > 50 {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": "limit must be 1-50"})
				return
			}
			limit = n
		}
		// Too short to search meaningfully: return nothing rather than everything.
		if utf8.RuneCountInString(q) < 2 {
			writeJSON(w, http.StatusOK, searchResponse{Query: q, Results: []productCard{}})
			return
		}

		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()

		const matches = `
			WITH matches AS (
				SELECT p.id,
				       p.name ILIKE $2 AS substring_match,
				       word_similarity($1, p.name) AS sim
				FROM product p
				WHERE p.name ILIKE $2 OR word_similarity($1, p.name) >= $3
			)`
		like := "%" + escapeLike(q) + "%"

		var total int
		if err := pool.QueryRow(ctx, matches+` SELECT count(*) FROM matches`, q, like, searchSimilarity).Scan(&total); err != nil {
			log.Printf("search count %q: %v", q, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}

		rows, err := pool.Query(ctx, matches+productCardSelect+`
			JOIN matches m ON m.id = p.id
			ORDER BY m.substring_match DESC, m.sim DESC, p.times_bought DESC, p.id
			LIMIT $4`, q, like, searchSimilarity, limit)
		if err != nil {
			log.Printf("search %q: %v", q, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		results, err := scanProductCards(rows)
		if err != nil {
			log.Printf("search scan %q: %v", q, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, searchResponse{Query: q, Total: total, Results: results})
	}
}
