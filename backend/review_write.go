package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5/pgconn"
)

// ---------- Writing reviews: POST /api/products/{id}/reviews ----------
//
// Like the reference review form: an overall rating plus gameplay, story,
// graphics and soundtrack (each 1-5), a nickname, a language and at least 150
// characters of text. One review per user per product (UNIQUE in the table).
// PLACEHOLDER: reviews are published immediately; there is no moderation queue.

const (
	minReviewText = 150
	maxReviewText = 5000
)

// Languages offered by the form (code -> label); keep in sync with the frontend.
var reviewLanguages = map[string]string{
	"en": "English EU", "de": "Deutsch", "fr": "Français", "es": "Español",
	"it": "Italiano", "lt": "Lietuvių", "pl": "Polski", "pt": "Português",
}

type reviewInput struct {
	Overall    int    `json:"overall"`
	Gameplay   int    `json:"gameplay"`
	Story      int    `json:"story"`
	Graphics   int    `json:"graphics"`
	Soundtrack int    `json:"soundtrack"`
	Nickname   string `json:"nickname"`
	Language   string `json:"language"`
	Text       string `json:"text"`
}

// validate trims the input and returns (field, message) for the first problem.
func (in *reviewInput) validate() (string, string) {
	in.Nickname = strings.Join(strings.Fields(in.Nickname), " ")
	in.Text = strings.TrimSpace(in.Text)
	for _, r := range []struct {
		field string
		v     int
	}{{"overall", in.Overall}, {"gameplay", in.Gameplay}, {"story", in.Story}, {"graphics", in.Graphics}, {"soundtrack", in.Soundtrack}} {
		if r.v < 1 || r.v > 5 {
			return r.field, "Choose a rating from 1 to 5 stars"
		}
	}
	if n := utf8.RuneCountInString(in.Nickname); n < 2 || n > 40 {
		return "nickname", "Nickname must be 2-40 characters"
	}
	if _, ok := reviewLanguages[in.Language]; !ok {
		return "language", "Choose a language"
	}
	if n := utf8.RuneCountInString(in.Text); n < minReviewText {
		return "text", "Your review must contain at least 150 characters"
	} else if n > maxReviewText {
		return "text", "Your review can be at most 5000 characters"
	}
	return "", ""
}

func (a *authService) createReview(w http.ResponseWriter, r *http.Request) {
	productID, ok := parseID(w, r, "id")
	if !ok {
		return
	}
	var in reviewInput
	r.Body = http.MaxBytesReader(w, r.Body, 32<<10)
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	if field, msg := in.validate(); field != "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": msg, "field": field})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}

	var id int64
	err = a.pool.QueryRow(ctx, `
		INSERT INTO review (product_id, user_id, nickname, text, language, rating, gameplay, story, graphics, soundtrack)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id`,
		productID, u.ID, in.Nickname, in.Text, in.Language, in.Overall, in.Gameplay, in.Story, in.Graphics, in.Soundtrack).Scan(&id)
	var pgErr *pgconn.PgError
	switch {
	case errors.As(err, &pgErr) && pgErr.Code == "23505": // unique (product_id, user_id)
		writeJSON(w, http.StatusConflict, map[string]string{"error": "You have already reviewed this product"})
	case errors.As(err, &pgErr) && pgErr.Code == "23503": // product doesn't exist
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "product not found"})
	case err != nil:
		log.Printf("create review product %d user %d: %v", productID, u.ID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
	default:
		writeJSON(w, http.StatusCreated, map[string]int64{"id": id})
	}
}

// GET /api/products/{id}/my-review -> {"reviewed": bool}: whether the
// logged-in user has already reviewed this product (the form is then closed).
func (a *authService) myReview(w http.ResponseWriter, r *http.Request) {
	productID, ok := parseID(w, r, "id")
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	var reviewed bool
	if err := a.pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM review WHERE product_id = $1 AND user_id = $2)`,
		productID, u.ID).Scan(&reviewed); err != nil {
		log.Printf("my review product %d: %v", productID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"reviewed": reviewed})
}
