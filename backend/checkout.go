package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"regexp"
	"time"

	"github.com/jackc/pgx/v5"
)

// ---------- Checkout: POST /api/checkout ----------
//
// Demo payment: every method succeeds immediately. The card form is checked
// in the browser; only the last four digits are sent here (for the order's
// payment reference), so no card data reaches or is stored by the server.
//
// In one transaction: re-price the cart from the database, claim unsold
// license keys (FOR UPDATE SKIP LOCKED, so two buyers never get the same key),
// create a paid order with its items, and bump the sales counters.

// PLACEHOLDER: no real payment provider; methods are labels only.
var paymentMethodNames = map[string]string{
	"card":     "Card",
	"bank":     "Bank transfer",
	"mobile":   "Mobile pay",
	"crypto":   "Crypto",
	"giftcard": "Gift card",
	"voucher":  "Voucher",
}

var last4Pattern = regexp.MustCompile(`^\d{4}$`)

type checkoutRequest struct {
	Items         []cartLineIn `json:"items"`
	PaymentMethod string       `json:"paymentMethod"`
	CardLast4     string       `json:"cardLast4"`
}

// checkoutError is a problem the buyer can fix (shown as-is, HTTP 409).
type checkoutError struct{ msg string }

func (e checkoutError) Error() string { return e.msg }

func (a *authService) checkout(w http.ResponseWriter, r *http.Request) {
	var in checkoutRequest
	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	method, ok := paymentMethodNames[in.PaymentMethod]
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown payment method"})
		return
	}
	if in.PaymentMethod == "card" && !last4Pattern.MatchString(in.CardLast4) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Card number is invalid"})
		return
	}
	if len(in.Items) == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Your cart is empty"})
		return
	}
	if len(in.Items) > maxCartLines {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "too many cart items"})
		return
	}
	seen := map[int64]bool{}
	for _, it := range in.Items {
		if it.OfferID <= 0 || it.Quantity < 1 || it.Quantity > maxCartQuantity || seen[it.OfferID] {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid cart item"})
			return
		}
		seen[it.OfferID] = true
	}

	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}

	ref := "VX-" + fmt.Sprint(time.Now().UnixMilli()%1e8)
	if in.PaymentMethod == "card" {
		ref = "•••• " + in.CardLast4
	}
	orderID, err := a.placeOrder(ctx, u.ID, in.Items, method, ref)
	var ce checkoutError
	switch {
	case errors.As(err, &ce):
		writeJSON(w, http.StatusConflict, map[string]string{"error": ce.msg})
	case err != nil:
		log.Printf("checkout user %d: %v", u.ID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "We're sorry — something went wrong. Please try again."})
	default:
		writeJSON(w, http.StatusCreated, map[string]int64{"orderId": orderID})
	}
}

func (a *authService) placeOrder(ctx context.Context, userID int64, items []cartLineIn, method, ref string) (int64, error) {
	tx, err := a.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx) //nolint:errcheck // no-op after Commit

	type line struct {
		offerID, productID int64
		name               string
		price, qty         int
		keys               []int64
	}
	lines := make([]line, 0, len(items))
	subtotal := 0
	for _, it := range items {
		l := line{offerID: it.OfferID, qty: it.Quantity}
		err := tx.QueryRow(ctx, `
			SELECT o.product_id, p.name, coalesce(o.sale_price_cents, o.price_cents)
			FROM product_offer o JOIN product p ON p.id = o.product_id
			WHERE o.id = $1`, it.OfferID).Scan(&l.productID, &l.name, &l.price)
		if errors.Is(err, pgx.ErrNoRows) {
			return 0, checkoutError{"Cart update required. An item in your cart is no longer available."}
		}
		if err != nil {
			return 0, err
		}
		rows, err := tx.Query(ctx, `
			SELECT id FROM license_key
			WHERE offer_id = $1 AND order_item_id IS NULL
			ORDER BY id LIMIT $2
			FOR UPDATE SKIP LOCKED`, it.OfferID, it.Quantity)
		if err != nil {
			return 0, err
		}
		if l.keys, err = pgx.CollectRows(rows, pgx.RowTo[int64]); err != nil {
			return 0, err
		}
		if len(l.keys) < it.Quantity {
			return 0, checkoutError{fmt.Sprintf("Only %d %s of %s left. Lower the quantity in your cart.",
				len(l.keys), map[bool]string{true: "key", false: "keys"}[len(l.keys) == 1], l.name)}
		}
		subtotal += l.price * l.qty
		lines = append(lines, l)
	}

	var orderID int64
	if err := tx.QueryRow(ctx, `
		INSERT INTO orders (user_id, total_cents, status, payment_provider, payment_ref)
		VALUES ($1, $2, 'paid', $3, $4) RETURNING id`,
		userID, subtotal+serviceFeeCents(subtotal), method, ref).Scan(&orderID); err != nil {
		return 0, err
	}
	for _, l := range lines {
		var itemID int64
		if err := tx.QueryRow(ctx, `
			INSERT INTO order_item (order_id, offer_id, unit_price_cents, quantity)
			VALUES ($1, $2, $3, $4) RETURNING id`, orderID, l.offerID, l.price, l.qty).Scan(&itemID); err != nil {
			return 0, err
		}
		if _, err := tx.Exec(ctx, `UPDATE license_key SET order_item_id = $1 WHERE id = ANY($2)`, itemID, l.keys); err != nil {
			return 0, err
		}
		if _, err := tx.Exec(ctx, `UPDATE product SET times_bought = times_bought + $1 WHERE id = $2`, l.qty, l.productID); err != nil {
			return 0, err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE seller SET sale_count = sale_count + $1
			WHERE id = (SELECT seller_id FROM product_offer WHERE id = $2)`, l.qty, l.offerID); err != nil {
			return 0, err
		}
	}
	return orderID, tx.Commit(ctx)
}
