package main

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/mail"
	"os"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/argon2"
)

// Tokens are deliberately long-lived; logging out puts the token's jti on the
// revoked_token blacklist so it stops working before it expires.
const tokenTTL = 10 * 365 * 24 * time.Hour

const (
	minPasswordLen = 8
	maxPasswordLen = 128
)

// ───────── Passwords (argon2id, PHC string format, same as db/seed.sql) ─────────

type argonParams struct {
	memory  uint32 // KiB
	time    uint32
	threads uint8
	keyLen  uint32
}

var defaultArgon = argonParams{memory: 64 * 1024, time: 3, threads: 4, keyLen: 32}

func hashPassword(password string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	p := defaultArgon
	key := argon2.IDKey([]byte(password), salt, p.time, p.memory, p.threads, p.keyLen)
	b64 := base64.RawStdEncoding
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, p.memory, p.time, p.threads, b64.EncodeToString(salt), b64.EncodeToString(key)), nil
}

// verifyPassword checks password against a PHC-format argon2id hash.
func verifyPassword(password, encoded string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false, errors.New("unsupported password hash")
	}
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil || version != argon2.Version {
		return false, errors.New("unsupported argon2 version")
	}
	var p argonParams
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &p.memory, &p.time, &p.threads); err != nil {
		return false, fmt.Errorf("bad argon2 params: %w", err)
	}
	b64 := base64.RawStdEncoding
	salt, err := b64.DecodeString(parts[4])
	if err != nil {
		return false, err
	}
	want, err := b64.DecodeString(parts[5])
	if err != nil {
		return false, err
	}
	got := argon2.IDKey([]byte(password), salt, p.time, p.memory, p.threads, uint32(len(want)))
	return subtle.ConstantTimeCompare(got, want) == 1, nil
}

// Compared against when the email doesn't exist, so a failed login takes the
// same time whether or not the account exists.
var dummyHash, _ = hashPassword("not-a-real-password")

// ───────── Tokens ─────────

func newUUID() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	b[6] = b[6]&0x0f | 0x40 // version 4
	b[8] = b[8]&0x3f | 0x80 // RFC 4122 variant
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:]), nil
}

type authService struct {
	pool   *pgxpool.Pool
	secret []byte
}

func newAuthService(pool *pgxpool.Pool) (*authService, error) {
	secret := os.Getenv("JWT_SECRET")
	if len(secret) < 32 {
		return nil, errors.New("JWT_SECRET must be set to at least 32 characters")
	}
	return &authService{pool: pool, secret: []byte(secret)}, nil
}

func (a *authService) issueToken(userID int64, now time.Time) (string, error) {
	jti, err := newUUID()
	if err != nil {
		return "", err
	}
	claims := jwt.RegisteredClaims{
		Subject:   fmt.Sprint(userID),
		ID:        jti,
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(now.Add(tokenTTL)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.secret)
}

// parseToken verifies the signature and expiry. It does not check the blacklist.
func (a *authService) parseToken(raw string) (*jwt.RegisteredClaims, error) {
	claims := &jwt.RegisteredClaims{}
	_, err := jwt.ParseWithClaims(raw, claims,
		func(*jwt.Token) (any, error) { return a.secret, nil },
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
		jwt.WithExpirationRequired(),
	)
	if err != nil {
		return nil, err
	}
	if claims.ID == "" || claims.Subject == "" {
		return nil, errors.New("token missing jti or sub")
	}
	return claims, nil
}

func bearerToken(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if len(h) > 7 && strings.EqualFold(h[:7], "Bearer ") {
		return strings.TrimSpace(h[7:])
	}
	return ""
}

type authUser struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Avatar    *string   `json:"avatar"` // image URL; null = show initials
	CreatedAt time.Time `json:"createdAt"`
}

var errUnauthorized = errors.New("unauthorized")

// authenticate returns the user behind the request's bearer token, or
// errUnauthorized if the token is missing, invalid, expired, revoked, or its
// user no longer exists. Use it from any handler that needs a logged-in user.
func (a *authService) authenticate(ctx context.Context, r *http.Request) (*authUser, *jwt.RegisteredClaims, error) {
	raw := bearerToken(r)
	if raw == "" {
		return nil, nil, errUnauthorized
	}
	claims, err := a.parseToken(raw)
	if err != nil {
		return nil, nil, errUnauthorized
	}
	var (
		u       authUser
		revoked bool
	)
	err = a.pool.QueryRow(ctx, `
		SELECT u.id, u.name, u.email::text, u.avatar, u.created_at,
		       EXISTS (SELECT 1 FROM revoked_token WHERE jti = $2::uuid)
		FROM users u WHERE u.id = $1::bigint`, claims.Subject, claims.ID).
		Scan(&u.ID, &u.Name, &u.Email, &u.Avatar, &u.CreatedAt, &revoked)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil, errUnauthorized
	}
	if err != nil {
		return nil, nil, err
	}
	if revoked {
		return nil, nil, errUnauthorized
	}
	return &u, claims, nil
}

// ───────── Handlers ─────────

type credentials struct {
	Email         string `json:"email"`
	Password      string `json:"password"`
	GetPromotions bool   `json:"getPromotions"`
}

func readCredentials(w http.ResponseWriter, r *http.Request) (credentials, bool) {
	var c credentials
	r.Body = http.MaxBytesReader(w, r.Body, 4<<10)
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return c, false
	}
	c.Email = strings.TrimSpace(c.Email)
	return c, true
}

// validEmail accepts a bare address like name@example.com (no display name).
func validEmail(s string) bool {
	if len(s) > 254 {
		return false
	}
	a, err := mail.ParseAddress(s)
	return err == nil && a.Address == s && strings.Contains(s[strings.LastIndex(s, "@"):], ".")
}

func validatePassword(p string) string {
	switch n := len([]rune(p)); {
	case n < minPasswordLen:
		return fmt.Sprintf("Password must be at least %d characters", minPasswordLen)
	case n > maxPasswordLen:
		return fmt.Sprintf("Password must be at most %d characters", maxPasswordLen)
	}
	return ""
}

type authResponse struct {
	Token string    `json:"token"`
	User  *authUser `json:"user"`
}

// POST /api/auth/register {email, password, getPromotions}
func (a *authService) register(w http.ResponseWriter, r *http.Request) {
	c, ok := readCredentials(w, r)
	if !ok {
		return
	}
	if !validEmail(c.Email) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Enter a valid email address", "field": "email"})
		return
	}
	if msg := validatePassword(c.Password); msg != "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": msg, "field": "password"})
		return
	}
	hash, err := hashPassword(c.Password)
	if err != nil {
		log.Printf("register hash: %v", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	// users.name is required but the form doesn't ask for one: start with the
	// part of the email before the @. email is citext + UNIQUE, so duplicates
	// are rejected regardless of letter case.
	name := c.Email[:strings.LastIndex(c.Email, "@")]
	var u authUser
	err = a.pool.QueryRow(ctx, `
		INSERT INTO users (name, email, hashed_password, get_promotions)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (email) DO NOTHING
		RETURNING id, name, email::text, avatar, created_at`, name, c.Email, hash, c.GetPromotions).
		Scan(&u.ID, &u.Name, &u.Email, &u.Avatar, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "An account with this email already exists", "field": "email"})
		return
	}
	if err != nil {
		log.Printf("register insert: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	a.respondWithToken(w, http.StatusCreated, &u)
}

// POST /api/auth/login {email, password}
// PLACEHOLDER: no rate limiting / lockout on repeated failures yet.
func (a *authService) login(w http.ResponseWriter, r *http.Request) {
	c, ok := readCredentials(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	var (
		u    authUser
		hash string
	)
	err := a.pool.QueryRow(ctx, `
		SELECT id, name, email::text, avatar, created_at, hashed_password
		FROM users WHERE email = $1`, c.Email).
		Scan(&u.ID, &u.Name, &u.Email, &u.Avatar, &u.CreatedAt, &hash)
	found := err == nil
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		log.Printf("login query: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	if !found {
		hash = dummyHash
	}
	match, err := verifyPassword(c.Password, hash)
	if err != nil {
		log.Printf("login verify (user %d): %v", u.ID, err)
	}
	if !found || !match {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Incorrect email or password"})
		return
	}
	a.respondWithToken(w, http.StatusOK, &u)
}

func (a *authService) respondWithToken(w http.ResponseWriter, status int, u *authUser) {
	token, err := a.issueToken(u.ID, time.Now())
	if err != nil {
		log.Printf("issue token: %v", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
		return
	}
	writeJSON(w, status, authResponse{Token: token, User: u})
}

// GET /api/auth/me
func (a *authService) me(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, _, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	writeJSON(w, http.StatusOK, u)
}

// POST /api/auth/logout — blacklists the token until it would have expired.
func (a *authService) logout(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	u, claims, err := a.authenticate(ctx, r)
	if a.authFailed(w, err) {
		return
	}
	_, err = a.pool.Exec(ctx, `
		INSERT INTO revoked_token (jti, user_id, expires_at) VALUES ($1::uuid, $2, $3)
		ON CONFLICT (jti) DO NOTHING`, claims.ID, u.ID, claims.ExpiresAt.Time)
	if err != nil {
		log.Printf("logout insert: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
		return
	}
	// Expired tokens are rejected anyway, so their blacklist rows can go.
	if _, err := a.pool.Exec(ctx, `DELETE FROM revoked_token WHERE expires_at < now()`); err != nil {
		log.Printf("prune revoked tokens: %v", err)
	}
	w.WriteHeader(http.StatusNoContent)
}

// authFailed writes the error response for a failed authenticate call.
func (a *authService) authFailed(w http.ResponseWriter, err error) bool {
	switch {
	case err == nil:
		return false
	case errors.Is(err, errUnauthorized):
		w.Header().Set("WWW-Authenticate", `Bearer`)
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "not logged in"})
	default:
		log.Printf("authenticate: %v", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
	}
	return true
}
