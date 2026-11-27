package main

import (
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func TestPasswordHashRoundTrip(t *testing.T) {
	h, err := hashPassword("correct horse")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(h, "$argon2id$v=19$m=65536,t=3,p=4$") {
		t.Fatalf("unexpected hash format %q", h)
	}
	if ok, err := verifyPassword("correct horse", h); err != nil || !ok {
		t.Fatalf("correct password rejected: %v %v", ok, err)
	}
	if ok, _ := verifyPassword("wrong horse", h); ok {
		t.Fatal("wrong password accepted")
	}
}

func TestVerifySeedHash(t *testing.T) {
	// db/seed.sql: every seeded user has the password "password123".
	const seed = "$argon2id$v=19$m=65536,t=3,p=4$Ub66z3Tmd7A1s+2ruaA9+w$zPwv2TlV8gKViYh6tUP+0c6F5xra8BVG545uLkYpWpI"
	if ok, err := verifyPassword("password123", seed); err != nil || !ok {
		t.Fatalf("seed hash: %v %v", ok, err)
	}
}

func TestTokens(t *testing.T) {
	a := &authService{secret: []byte(strings.Repeat("k", 32))}
	now := time.Now()
	raw, err := a.issueToken(42, now)
	if err != nil {
		t.Fatal(err)
	}
	c, err := a.parseToken(raw)
	if err != nil {
		t.Fatal(err)
	}
	if c.Subject != "42" || len(c.ID) != 36 || c.ExpiresAt.Sub(now) < 9*365*24*time.Hour {
		t.Fatalf("bad claims %+v", c)
	}

	other := &authService{secret: []byte(strings.Repeat("x", 32))}
	if _, err := other.parseToken(raw); err == nil {
		t.Fatal("token signed with another key accepted")
	}
	if _, err := a.parseToken(raw[:len(raw)-2] + "AA"); err == nil {
		t.Fatal("tampered signature accepted")
	}
	expired, _ := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		Subject: "1", ID: "x", ExpiresAt: jwt.NewNumericDate(now.Add(-time.Minute)),
	}).SignedString(a.secret)
	if _, err := a.parseToken(expired); err == nil {
		t.Fatal("expired token accepted")
	}
	none, _ := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.RegisteredClaims{
		Subject: "1", ID: "x", ExpiresAt: jwt.NewNumericDate(now.Add(time.Hour)),
	}).SignedString(jwt.UnsafeAllowNoneSignatureType)
	if _, err := a.parseToken(none); err == nil {
		t.Fatal("alg=none token accepted")
	}
}

func TestValidEmail(t *testing.T) {
	for s, want := range map[string]bool{
		"a@b.co":            true,
		"first.last@ex.com": true,
		"nope":              false,
		"a@b":               false,
		"Name <a@b.co>":     false,
		"a@b.co ":           false,
	} {
		if got := validEmail(s); got != want {
			t.Errorf("validEmail(%q) = %v, want %v", s, got, want)
		}
	}
}

func TestServiceFee(t *testing.T) {
	// Flat €1.30 per purchase; nothing for an empty cart.
	for sub, want := range map[int]int{0: 0, 1: 130, 690: 130, 99999: 130} {
		if got := serviceFeeCents(sub); got != want {
			t.Errorf("serviceFeeCents(%d) = %d, want %d", sub, got, want)
		}
	}
}

func TestReviewInputValidate(t *testing.T) {
	ok := func() reviewInput {
		return reviewInput{5, 4, 3, 5, 4, "  Gamer   One ", "en", strings.Repeat("a", 150)}
	}
	in := ok()
	if f, m := in.validate(); f != "" || in.Nickname != "Gamer One" {
		t.Fatalf("valid input rejected: %s %s (%q)", f, m, in.Nickname)
	}
	for name, mut := range map[string]func(*reviewInput){
		"overall": func(r *reviewInput) { r.Overall = 0 }, "story": func(r *reviewInput) { r.Story = 6 },
		"nickname": func(r *reviewInput) { r.Nickname = "x" }, "language": func(r *reviewInput) { r.Language = "xx" },
		"text": func(r *reviewInput) { r.Text = strings.Repeat("a", 149) },
	} {
		in := ok()
		mut(&in)
		if f, _ := in.validate(); f != name {
			t.Errorf("%s: got field %q", name, f)
		}
	}
}
