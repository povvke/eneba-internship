package main

import (
	"context"
	"fmt"
	"log"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// ---------- Store listing: GET /api/store ----------
//
// Query parameters (all optional; list params accept "1,4" or repeated keys):
//   search      product name, typo tolerant (pg_trgm)
//   category    category ids          platform  platform ids
//   genre       genre ids             os        system ids (Windows, macOS, Linux)
//   region      region names          price_min / price_max  euros, on the card price
//   order       most_popular | price_asc | price_desc | date_desc | date_asc |
//               name_asc | name_desc | relevance (default: relevance when
//               searching, otherwise most_popular)
//   page, limit (default 20, max 60)
//
// Filtering is done in SQL. Within a group options are OR-ed, groups are
// AND-ed. Facet counts for a group apply every filter except that group's own,
// so each option shows how many results ticking it would add.

const storeCheapestOffer = `
	JOIN LATERAL (
		SELECT price_cents, sale_price_cents
		FROM product_offer
		WHERE product_id = p.id
		ORDER BY coalesce(sale_price_cents, price_cents), id
		LIMIT 1
	) o ON true`

const cardPrice = "coalesce(o.sale_price_cents, o.price_cents)"

var storeOrders = map[string]string{
	"most_popular": "p.times_bought DESC",
	"price_asc":    cardPrice + " ASC",
	"price_desc":   cardPrice + " DESC",
	"date_desc":    "p.release_date DESC NULLS LAST",
	"date_asc":     "p.release_date ASC NULLS LAST",
	"name_asc":     "p.name ASC",
	"name_desc":    "p.name DESC",
}

type storeFilters struct {
	search             string
	categories         []int64
	platforms          []int64
	genres             []int64
	systems            []int64
	regions            []string
	priceMin, priceMax *int   // cents
	likedBy            *int64 // only this user's favorites (set by the server, never from the query)
}

// condition is one WHERE clause, written with "?" placeholders that are
// numbered when the query is assembled.
type condition struct {
	group string // facet group it belongs to ("" = always applied)
	sql   string
	args  []any
}

func (f storeFilters) conditions() []condition {
	var cs []condition
	if f.likedBy != nil {
		// Group "" is never skipped, so facet counts stay within the favorites too.
		cs = append(cs, condition{"", "EXISTS (SELECT 1 FROM user_liked_product l WHERE l.product_id = p.id AND l.user_id = ?)",
			[]any{*f.likedBy}})
	}
	if f.search != "" {
		cs = append(cs, condition{"search", "(p.name ILIKE ? OR word_similarity(?, p.name) >= ?)",
			[]any{"%" + escapeLike(f.search) + "%", f.search, searchSimilarity}})
	}
	if len(f.categories) > 0 {
		cs = append(cs, condition{"category", "p.category_id = ANY(?)", []any{f.categories}})
	}
	if len(f.platforms) > 0 {
		cs = append(cs, condition{"platform", "p.platform_id = ANY(?)", []any{f.platforms}})
	}
	if len(f.systems) > 0 {
		cs = append(cs, condition{"os", "p.system_id = ANY(?)", []any{f.systems}})
	}
	if len(f.regions) > 0 {
		cs = append(cs, condition{"region", "p.region = ANY(?)", []any{f.regions}})
	}
	if len(f.genres) > 0 {
		cs = append(cs, condition{"genre",
			"EXISTS (SELECT 1 FROM product_genre pg WHERE pg.product_id = p.id AND pg.genre_id = ANY(?))", []any{f.genres}})
	}
	if f.priceMin != nil {
		cs = append(cs, condition{"price", cardPrice + " >= ?", []any{*f.priceMin}})
	}
	if f.priceMax != nil {
		cs = append(cs, condition{"price", cardPrice + " <= ?", []any{*f.priceMax}})
	}
	return cs
}

// where builds "WHERE …" (or "") skipping one facet group, numbering
// placeholders from start. Returns the SQL and its arguments.
func where(cs []condition, skipGroup string, start int) (string, []any) {
	var parts []string
	var args []any
	n := start
	for _, c := range cs {
		if skipGroup != "" && c.group == skipGroup {
			continue
		}
		s := c.sql
		for strings.Contains(s, "?") {
			s = strings.Replace(s, "?", "$"+strconv.Itoa(n), 1)
			n++
		}
		parts = append(parts, s)
		args = append(args, c.args...)
	}
	if len(parts) == 0 {
		return "", nil
	}
	return "WHERE " + strings.Join(parts, " AND "), args
}

// ---------- Parsing ----------

func parseIDList(vals []string) ([]int64, error) {
	var ids []int64
	for _, v := range vals {
		for _, part := range strings.Split(v, ",") {
			part = strings.TrimSpace(part)
			if part == "" {
				continue
			}
			id, err := strconv.ParseInt(part, 10, 64)
			if err != nil || id <= 0 {
				return nil, fmt.Errorf("invalid id %q", part)
			}
			ids = append(ids, id)
		}
	}
	if len(ids) > 50 {
		return nil, fmt.Errorf("too many values")
	}
	return ids, nil
}

func parseStrList(vals []string) ([]string, error) {
	var out []string
	for _, v := range vals {
		for _, part := range strings.Split(v, ",") {
			part = strings.TrimSpace(part)
			if part == "" {
				continue
			}
			if utf8.RuneCountInString(part) > 50 {
				return nil, fmt.Errorf("value too long")
			}
			out = append(out, part)
		}
	}
	if len(out) > 50 {
		return nil, fmt.Errorf("too many values")
	}
	return out, nil
}

// parseEuros turns "12.5" into 1250 cents; "" means no bound.
func parseEuros(s string) (*int, error) {
	s = strings.TrimSpace(strings.ReplaceAll(s, ",", "."))
	if s == "" {
		return nil, nil
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil || v < 0 || v > 100000 || math.IsNaN(v) {
		return nil, fmt.Errorf("invalid price %q", s)
	}
	c := int(math.Round(v * 100))
	return &c, nil
}

type storeQuery struct {
	filters storeFilters
	order   string
	page    int
	limit   int
}

func parseStoreQuery(q url.Values) (storeQuery, error) {
	var sq storeQuery
	var err error
	f := &sq.filters
	f.search = strings.Join(strings.Fields(q.Get("search")), " ")
	if utf8.RuneCountInString(f.search) > 100 {
		return sq, fmt.Errorf("search too long")
	}
	if utf8.RuneCountInString(f.search) < 2 {
		f.search = "" // too short to filter meaningfully
	}
	if f.categories, err = parseIDList(q["category"]); err != nil {
		return sq, fmt.Errorf("category: %w", err)
	}
	if f.platforms, err = parseIDList(q["platform"]); err != nil {
		return sq, fmt.Errorf("platform: %w", err)
	}
	if f.genres, err = parseIDList(q["genre"]); err != nil {
		return sq, fmt.Errorf("genre: %w", err)
	}
	if f.systems, err = parseIDList(q["os"]); err != nil {
		return sq, fmt.Errorf("os: %w", err)
	}
	if f.regions, err = parseStrList(q["region"]); err != nil {
		return sq, fmt.Errorf("region: %w", err)
	}
	if f.priceMin, err = parseEuros(q.Get("price_min")); err != nil {
		return sq, err
	}
	if f.priceMax, err = parseEuros(q.Get("price_max")); err != nil {
		return sq, err
	}

	sq.order = q.Get("order")
	if sq.order == "" {
		if f.search != "" {
			sq.order = "relevance"
		} else {
			sq.order = "most_popular"
		}
	}
	if _, ok := storeOrders[sq.order]; !ok && sq.order != "relevance" {
		return sq, fmt.Errorf("unknown order %q", sq.order)
	}
	if sq.order == "relevance" && f.search == "" {
		sq.order = "most_popular" // nothing to be relevant to
	}

	sq.page, sq.limit = 1, 20
	if s := q.Get("page"); s != "" {
		if sq.page, err = strconv.Atoi(s); err != nil || sq.page < 1 || sq.page > 10000 {
			return sq, fmt.Errorf("invalid page")
		}
	}
	if s := q.Get("limit"); s != "" {
		if sq.limit, err = strconv.Atoi(s); err != nil || sq.limit < 1 || sq.limit > 60 {
			return sq, fmt.Errorf("limit must be 1-60")
		}
	}
	return sq, nil
}

// ---------- Handler ----------

type facetOption struct {
	ID    *int64 `json:"id,omitempty"` // null for regions (identified by name)
	Name  string `json:"name"`
	Count int    `json:"count"`
}

type storeResponse struct {
	Total   int           `json:"total"`
	Page    int           `json:"page"`
	Pages   int           `json:"pages"`
	Limit   int           `json:"limit"`
	Order   string        `json:"order"`
	Results []productCard `json:"results"`
	Facets  struct {
		Categories []facetOption `json:"categories"`
		Platforms  []facetOption `json:"platforms"`
		Genres     []facetOption `json:"genres"`
		Systems    []facetOption `json:"systems"`
		Regions    []facetOption `json:"regions"`
	} `json:"facets"`
}

// facetSQL counts filtered products per option of one group (every filter
// except the group's own), listing all options, including empty ones.
var facetSQL = map[string]string{
	"category": `SELECT c.id, c.name, count(f.id) FROM category c
		LEFT JOIN (SELECT p.id, p.category_id FROM product p ` + storeCheapestOffer + ` %s) f ON f.category_id = c.id
		GROUP BY c.id ORDER BY count(f.id) DESC, c.sort_order, c.name`,
	"platform": `SELECT pl.id, pl.name, count(f.id) FROM platform pl
		LEFT JOIN (SELECT p.id, p.platform_id FROM product p ` + storeCheapestOffer + ` %s) f ON f.platform_id = pl.id
		GROUP BY pl.id ORDER BY count(f.id) DESC, pl.name`,
	"os": `SELECT s.id, s.name, count(f.id) FROM system s
		LEFT JOIN (SELECT p.id, p.system_id FROM product p ` + storeCheapestOffer + ` %s) f ON f.system_id = s.id
		GROUP BY s.id ORDER BY count(f.id) DESC, s.id`,
	"genre": `SELECT g.id, g.name, count(f.id) FROM genre g
		LEFT JOIN product_genre pg ON pg.genre_id = g.id
		LEFT JOIN (SELECT p.id FROM product p ` + storeCheapestOffer + ` %s) f ON f.id = pg.product_id
		GROUP BY g.id ORDER BY count(f.id) DESC, g.name`,
	"region": `SELECT NULL::bigint, r.region, count(f.id) FROM (SELECT DISTINCT region FROM product) r
		LEFT JOIN (SELECT p.id, p.region FROM product p ` + storeCheapestOffer + ` %s) f ON f.region = r.region
		GROUP BY r.region ORDER BY count(f.id) DESC, r.region`,
}

func storeHandler(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		sq, err := parseStoreQuery(r.URL.Query())
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		resp, err := runStoreQuery(ctx, pool, sq)
		if err != nil {
			log.Printf("store %s: %v", r.URL.RawQuery, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, resp)
	}
}

func runStoreQuery(ctx context.Context, pool *pgxpool.Pool, sq storeQuery) (*storeResponse, error) {
	resp := &storeResponse{Page: sq.page, Limit: sq.limit, Order: sq.order, Results: []productCard{}}
	cs := sq.filters.conditions()

	// Total
	whereAll, args := where(cs, "", 1)
	if err := pool.QueryRow(ctx, "SELECT count(*) FROM product p "+storeCheapestOffer+" "+whereAll, args...).Scan(&resp.Total); err != nil {
		return nil, err
	}
	resp.Pages = (resp.Total + sq.limit - 1) / sq.limit

	// Page of results. The ORDER BY comes from a fixed map, never the request.
	order := storeOrders[sq.order]
	if sq.order == "relevance" {
		n := len(args) + 1
		order = fmt.Sprintf("(p.name ILIKE $%d) DESC, word_similarity($%d, p.name) DESC, p.times_bought DESC",
			n, n+1)
		args = append(args, "%"+escapeLike(sq.filters.search)+"%", sq.filters.search)
	}
	n := len(args) + 1
	args = append(args, sq.limit, (sq.page-1)*sq.limit)
	rows, err := pool.Query(ctx, productCardSelect+" "+whereAll+" ORDER BY "+order+", p.id"+
		fmt.Sprintf(" LIMIT $%d OFFSET $%d", n, n+1), args...)
	if err != nil {
		return nil, err
	}
	if resp.Results, err = scanProductCards(rows); err != nil {
		return nil, err
	}

	// Facets
	targets := map[string]*[]facetOption{
		"category": &resp.Facets.Categories, "platform": &resp.Facets.Platforms, "genre": &resp.Facets.Genres,
		"os": &resp.Facets.Systems, "region": &resp.Facets.Regions,
	}
	for group, dst := range targets {
		wh, a := where(cs, group, 1)
		rows, err := pool.Query(ctx, fmt.Sprintf(facetSQL[group], wh), a...)
		if err != nil {
			return nil, fmt.Errorf("facet %s: %w", group, err)
		}
		opts, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (facetOption, error) {
			var o facetOption
			err := row.Scan(&o.ID, &o.Name, &o.Count)
			return o, err
		})
		if err != nil {
			return nil, fmt.Errorf("facet %s: %w", group, err)
		}
		*dst = opts
	}
	return resp, nil
}
