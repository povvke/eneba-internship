package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"time"
)

// ---------- Cart quote: POST /api/cart/quote ----------
//
// The cart itself lives in the browser (localStorage); nothing is reserved.
// The frontend calls this only when it needs authoritative numbers (the
// checkout page): it sends offer ids + quantities and gets back current
// prices, how many keys are in stock, and the totals including the fee.

const (
	maxCartLines    = 50
	maxCartQuantity = 10 // per line; keep in sync with frontend/src/cart/cart.ts
)

// serviceFeeCents is the flat €1.30 fee added to every purchase (none for an
// empty cart).
const flatServiceFeeCents = 130 // keep in sync with frontend/src/cart/cart.ts

func serviceFeeCents(subtotal int) int {
	if subtotal <= 0 {
		return 0
	}
	return flatServiceFeeCents
}

type cartLineIn struct {
	OfferID  int64 `json:"offerId"`
	Quantity int   `json:"quantity"`
}

type cartLineOut struct {
	OfferID         int64      `json:"offerId"`
	ProductID       int64      `json:"productId"`
	Name            string     `json:"name"`
	Cover           *string    `json:"cover"`
	Platform        string     `json:"platform"`
	Region          string     `json:"region"`
	Seller          sellerInfo `json:"seller"`
	PriceCents      int        `json:"priceCents"`
	OldPriceCents   *int       `json:"oldPriceCents"`
	CashbackCents   int        `json:"cashbackCents"` // per unit, raw cents (0 = none)
	Quantity        int        `json:"quantity"`
	Available       int        `json:"available"` // unsold keys right now (not reserved)
	LineTotalCents  int        `json:"lineTotalCents"`
	LineCashback    int        `json:"lineCashbackCents"`
	QuantityTooHigh bool       `json:"quantityTooHigh"` // more requested than in stock
}

type cartQuote struct {
	Items         []cartLineOut `json:"items"`
	Missing       []int64       `json:"missing"` // offers that no longer exist
	SubtotalCents int           `json:"subtotalCents"`
	FeeCents      int           `json:"feeCents"`
	TotalCents    int           `json:"totalCents"`
	CashbackCents int           `json:"cashbackCents"`
}

func (a *authService) cartQuote(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Items []cartLineIn `json:"items"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	if len(in.Items) > maxCartLines {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "too many cart items"})
		return
	}
	ids := make([]int64, 0, len(in.Items))
	qty := map[int64]int{}
	for _, it := range in.Items {
		if it.OfferID <= 0 || it.Quantity < 1 || it.Quantity > maxCartQuantity {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid cart item"})
			return
		}
		if _, dup := qty[it.OfferID]; !dup {
			ids = append(ids, it.OfferID)
		}
		qty[it.OfferID] = it.Quantity
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	if _, _, err := a.authenticate(ctx, r); a.authFailed(w, err) {
		return
	}

	rows, err := a.pool.Query(ctx, `
		SELECT o.id, p.id, p.name, p.cover, pl.name, p.region,
		       s.id, s.name, s.verified, s.rating::float8, s.sale_count, s.avatar,
		       coalesce(o.sale_price_cents, o.price_cents),
		       CASE WHEN o.sale_price_cents IS NOT NULL THEN o.price_cents END,
		       o.cashback_cents,
		       (SELECT count(*) FROM license_key k WHERE k.offer_id = o.id AND k.order_item_id IS NULL)
		FROM product_offer o
		JOIN product p ON p.id = o.product_id
		JOIN platform pl ON pl.id = p.platform_id
		JOIN seller s ON s.id = o.seller_id
		WHERE o.id = ANY($1)`, ids)
	if err != nil {
		log.Printf("cart quote: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	found := map[int64]cartLineOut{}
	for rows.Next() {
		var l cartLineOut
		if err := rows.Scan(&l.OfferID, &l.ProductID, &l.Name, &l.Cover, &l.Platform, &l.Region,
			&l.Seller.ID, &l.Seller.Name, &l.Seller.Verified, &l.Seller.Rating, &l.Seller.SaleCount, &l.Seller.Avatar,
			&l.PriceCents, &l.OldPriceCents, &l.CashbackCents, &l.Available); err != nil {
			rows.Close()
			log.Printf("cart quote scan: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		found[l.OfferID] = l
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		log.Printf("cart quote rows: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}

	q := cartQuote{Items: []cartLineOut{}, Missing: []int64{}}
	for _, id := range ids { // keep the cart's order
		l, ok := found[id]
		if !ok {
			q.Missing = append(q.Missing, id)
			continue
		}
		l.Quantity = qty[id]
		l.QuantityTooHigh = l.Quantity > l.Available
		l.LineTotalCents = l.PriceCents * l.Quantity
		l.LineCashback = l.CashbackCents * l.Quantity
		q.SubtotalCents += l.LineTotalCents
		q.CashbackCents += l.LineCashback
		q.Items = append(q.Items, l)
	}
	q.FeeCents = serviceFeeCents(q.SubtotalCents)
	q.TotalCents = q.SubtotalCents + q.FeeCents
	writeJSON(w, http.StatusOK, q)
}
