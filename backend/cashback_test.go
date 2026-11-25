package main

import "testing"

func TestCashbackDisplay(t *testing.T) {
	ptr := func(n int) *int { return &n }
	cases := []struct {
		name            string
		cashback, price int
		wantCents       *int
		wantPct         *int
	}{
		{"none", 0, 2000, nil, nil},
		{"exactly one euro is an amount", 100, 2000, ptr(100), nil},
		{"above one euro is an amount", 250, 2000, ptr(250), nil},
		{"below one euro is a percentage", 99, 398, nil, ptr(25)},
		{"percentage rounds", 75, 1000, nil, ptr(8)},
		{"tiny cashback is at least 1%", 50, 9000, nil, ptr(1)},
		{"bad price", 50, 0, nil, nil},
	}
	for _, c := range cases {
		gotC, gotP := cashbackDisplay(c.cashback, c.price)
		if !eq(gotC, c.wantCents) || !eq(gotP, c.wantPct) {
			t.Errorf("%s: cashbackDisplay(%d, %d) = (%v, %v), want (%v, %v)",
				c.name, c.cashback, c.price, deref(gotC), deref(gotP), deref(c.wantCents), deref(c.wantPct))
		}
	}
}

func eq(a, b *int) bool { return (a == nil && b == nil) || (a != nil && b != nil && *a == *b) }
func deref(p *int) any {
	if p == nil {
		return nil
	}
	return *p
}
