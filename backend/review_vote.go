package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
)

// ---------- Review votes ----------
//
// One vote per user per review (review_vote's primary key is
// (review_id, user_id)): voting again replaces the old vote, 0 removes it.
// A review's score is the sum of its votes.

// PUT /api/reviews/{id}/vote {"value": 1 | -1 | 0} -> {"score", "myVote"}
func (a *authService) voteReview(w http.ResponseWriter, r *http.Request) {
	reviewID, ok := parseID(w, r, "id")
	if !ok {
		return
	}
	var in struct {
		Value int `json:"value"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1<<10)
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil || in.Value < -1 || in.Value > 1 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "value must be 1, -1 or 0"})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}

	var author int64
	err = a.pool.QueryRow(ctx, `SELECT user_id FROM review WHERE id = $1`, reviewID).Scan(&author)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "review not found"})
		return
	}
	if err == nil && author == u.ID {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "You can't vote on your own review"})
		return
	}
	if err == nil {
		if in.Value == 0 {
			_, err = a.pool.Exec(ctx, `DELETE FROM review_vote WHERE review_id = $1 AND user_id = $2`, reviewID, u.ID)
		} else {
			_, err = a.pool.Exec(ctx, `
				INSERT INTO review_vote (review_id, user_id, value) VALUES ($1, $2, $3)
				ON CONFLICT (review_id, user_id) DO UPDATE SET value = EXCLUDED.value`, reviewID, u.ID, in.Value)
		}
	}
	var score int
	if err == nil {
		err = a.pool.QueryRow(ctx, `SELECT coalesce(sum(value), 0)::int FROM review_vote WHERE review_id = $1`, reviewID).Scan(&score)
	}
	if err != nil {
		log.Printf("vote review %d user %d: %v", reviewID, u.ID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]int{"score": score, "myVote": in.Value})
}

// GET /api/products/{id}/my-votes -> {"votes": {reviewId: 1|-1}, "own": [reviewId]}
// The logged-in user's votes on this product's reviews, and which reviews are
// their own (those can't be voted on).
func (a *authService) myReviewVotes(w http.ResponseWriter, r *http.Request) {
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
	rows, err := a.pool.Query(ctx, `
		SELECT r.id, coalesce(v.value, 0), r.user_id = $2
		FROM review r
		LEFT JOIN review_vote v ON v.review_id = r.id AND v.user_id = $2
		WHERE r.product_id = $1 AND (v.value IS NOT NULL OR r.user_id = $2)`, productID, u.ID)
	if err != nil {
		log.Printf("my votes product %d: %v", productID, err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	defer rows.Close()
	votes := map[string]int{}
	own := []int64{}
	for rows.Next() {
		var id int64
		var value int
		var mine bool
		if err := rows.Scan(&id, &value, &mine); err != nil {
			log.Printf("my votes scan: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		if value != 0 {
			votes[strconv.FormatInt(id, 10)] = value
		}
		if mine {
			own = append(own, id)
		}
	}
	if err := rows.Err(); err != nil {
		log.Printf("my votes rows: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"votes": votes, "own": own})
}
