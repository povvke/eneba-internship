package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// ---------- Favorites (user_liked_product) ----------

// GET /api/wishlist — the store listing (same filters, facets, sorting and
// paging as GET /api/store) limited to the logged-in user's favorites.
func (a *authService) wishlist(w http.ResponseWriter, r *http.Request) {
	sq, err := parseStoreQuery(r.URL.Query())
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	sq.filters.likedBy = &u.ID
	resp, err := runStoreQuery(ctx, a.pool, sq)
	if err != nil {
		log.Printf("wishlist %s: %v", r.URL.RawQuery, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

// GET /api/wishlist/ids — ids of every favorited product, so cards can show
// their saved state.
func (a *authService) wishlistIDs(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	rows, err := a.pool.Query(ctx, `SELECT product_id FROM user_liked_product WHERE user_id = $1 ORDER BY product_id`, u.ID)
	if err == nil {
		var ids []int64
		ids, err = pgx.CollectRows(rows, pgx.RowTo[int64])
		if err == nil {
			if ids == nil {
				ids = []int64{}
			}
			writeJSON(w, http.StatusOK, ids)
			return
		}
	}
	log.Printf("wishlist ids: %v", err)
	writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
}

// PUT /api/wishlist/{id} adds a favorite, DELETE removes it. Both are idempotent.
func (a *authService) setFavorite(add bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		productID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || productID <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid product id"})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()
		u, _, err := a.authenticate(ctx, r)
		if a.authFailed(w, err) {
			return
		}
		if add {
			_, err = a.pool.Exec(ctx, `INSERT INTO user_liked_product (user_id, product_id) VALUES ($1, $2)
				ON CONFLICT DO NOTHING`, u.ID, productID)
		} else {
			_, err = a.pool.Exec(ctx, `DELETE FROM user_liked_product WHERE user_id = $1 AND product_id = $2`, u.ID, productID)
		}
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" { // foreign key: no such product
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "product not found"})
			return
		}
		if err != nil {
			log.Printf("set favorite %d/%d: %v", u.ID, productID, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

// ---------- Orders ----------

type orderItem struct {
	ProductID      int64   `json:"productId"`
	Name           string  `json:"name"`
	Cover          *string `json:"cover"`
	Platform       string  `json:"platform"`
	Region         string  `json:"region"`
	Seller         string  `json:"seller"`
	UnitPriceCents int     `json:"unitPriceCents"`
	Quantity       int     `json:"quantity"`
}

type order struct {
	ID         int64       `json:"id"`
	CreatedAt  time.Time   `json:"createdAt"`
	Status     string      `json:"status"`
	TotalCents int         `json:"totalCents"`
	Items      []orderItem `json:"items"`
}

// GET /api/orders — the logged-in user's orders, newest first, with their items.
// PLACEHOLDER: no paging; fine while users have a handful of orders.
func (a *authService) orders(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	rows, err := a.pool.Query(ctx, `
		SELECT o.id, o.created_at, o.status, o.total_cents,
		       coalesce(json_agg(json_build_object(
		           'productId', p.id, 'name', p.name, 'cover', p.cover, 'platform', pl.name,
		           'region', p.region, 'seller', s.name,
		           'unitPriceCents', oi.unit_price_cents, 'quantity', oi.quantity)
		         ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]')
		FROM orders o
		LEFT JOIN order_item oi ON oi.order_id = o.id
		LEFT JOIN product_offer po ON po.id = oi.offer_id
		LEFT JOIN product p ON p.id = po.product_id
		LEFT JOIN platform pl ON pl.id = p.platform_id
		LEFT JOIN seller s ON s.id = po.seller_id
		WHERE o.user_id = $1
		GROUP BY o.id
		ORDER BY o.created_at DESC, o.id DESC`, u.ID)
	if err == nil {
		var list []order
		list, err = pgx.CollectRows(rows, func(row pgx.CollectableRow) (order, error) {
			var o order
			err := row.Scan(&o.ID, &o.CreatedAt, &o.Status, &o.TotalCents, &o.Items)
			return o, err
		})
		if err == nil {
			if list == nil {
				list = []order{}
			}
			writeJSON(w, http.StatusOK, list)
			return
		}
	}
	log.Printf("orders: %v", err)
	writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
}

// ---------- Order details & keys ----------

type orderDetailItem struct {
	ID int64 `json:"id"` // order_item id, used to fetch its keys
	orderItem
	Keys int `json:"keys"` // how many keys were delivered for this item
}

type orderDetail struct {
	ID              int64             `json:"id"`
	CreatedAt       time.Time         `json:"createdAt"`
	Status          string            `json:"status"`
	TotalCents      int               `json:"totalCents"`
	PaymentProvider *string           `json:"paymentProvider"`
	PaymentRef      *string           `json:"paymentRef"`
	Items           []orderDetailItem `json:"items"`
}

// parseID reads a positive integer path value, writing a 400 if it isn't one.
func parseID(w http.ResponseWriter, r *http.Request, name string) (int64, bool) {
	id, err := strconv.ParseInt(r.PathValue(name), 10, 64)
	if err != nil || id <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid " + name})
		return 0, false
	}
	return id, true
}

// GET /api/orders/{id} — one of the logged-in user's orders. Key values are
// not included; they're fetched one item at a time with the endpoint below.
func (a *authService) orderDetail(w http.ResponseWriter, r *http.Request) {
	orderID, ok := parseID(w, r, "id")
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}

	var o orderDetail
	// Someone else's order is reported as missing, not forbidden.
	err = a.pool.QueryRow(ctx, `
		SELECT id, created_at, status, total_cents, payment_provider, payment_ref
		FROM orders WHERE id = $1 AND user_id = $2`, orderID, u.ID).
		Scan(&o.ID, &o.CreatedAt, &o.Status, &o.TotalCents, &o.PaymentProvider, &o.PaymentRef)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "order not found"})
		return
	}
	if err == nil {
		var rows pgx.Rows
		rows, err = a.pool.Query(ctx, `
			SELECT oi.id, p.id, p.name, p.cover, pl.name, p.region, s.name, oi.unit_price_cents, oi.quantity,
			       (SELECT count(*) FROM license_key k WHERE k.order_item_id = oi.id)
			FROM order_item oi
			JOIN product_offer po ON po.id = oi.offer_id
			JOIN product p ON p.id = po.product_id
			JOIN platform pl ON pl.id = p.platform_id
			JOIN seller s ON s.id = po.seller_id
			WHERE oi.order_id = $1
			ORDER BY oi.id`, o.ID)
		if err == nil {
			o.Items, err = pgx.CollectRows(rows, func(row pgx.CollectableRow) (orderDetailItem, error) {
				var it orderDetailItem
				err := row.Scan(&it.ID, &it.ProductID, &it.Name, &it.Cover, &it.Platform, &it.Region, &it.Seller,
					&it.UnitPriceCents, &it.Quantity, &it.Keys)
				return it, err
			})
		}
	}
	if err != nil {
		log.Printf("order %d: %v", orderID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	if o.Items == nil {
		o.Items = []orderDetailItem{}
	}
	writeJSON(w, http.StatusOK, o)
}

// GET /api/orders/{id}/items/{itemId}/keys — the license keys delivered for
// one purchased item. Only the order's owner gets them, and only once paid.
func (a *authService) orderItemKeys(w http.ResponseWriter, r *http.Request) {
	orderID, ok := parseID(w, r, "id")
	if !ok {
		return
	}
	itemID, ok := parseID(w, r, "itemId")
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	// Keys are sensitive: never cache them in the browser or a proxy.
	w.Header().Set("Cache-Control", "no-store")

	var status string
	err = a.pool.QueryRow(ctx, `
		SELECT o.status FROM order_item oi JOIN orders o ON o.id = oi.order_id
		WHERE oi.id = $1 AND o.id = $2 AND o.user_id = $3`, itemID, orderID, u.ID).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "item not found"})
		return
	}
	if err == nil && status != "paid" {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "Keys are available once the order is paid"})
		return
	}
	var keys []string
	if err == nil {
		var rows pgx.Rows
		rows, err = a.pool.Query(ctx, `SELECT key_value FROM license_key WHERE order_item_id = $1 ORDER BY id`, itemID)
		if err == nil {
			keys, err = pgx.CollectRows(rows, pgx.RowTo[string])
		}
	}
	if err != nil {
		log.Printf("order %d item %d keys: %v", orderID, itemID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	if keys == nil {
		keys = []string{}
	}
	// PLACEHOLDER: no audit log of key reveals yet.
	writeJSON(w, http.StatusOK, map[string][]string{"keys": keys})
}
