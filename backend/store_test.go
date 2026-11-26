package main

import (
	"net/url"
	"reflect"
	"testing"
)

func TestParseStoreQuery(t *testing.T) {
	q, err := parseStoreQuery(url.Values{
		"genre": {"1,4", "6"}, "category": {"2"}, "region": {"Global,Europe"},
		"price_min": {"5"}, "price_max": {"12,5"}, "page": {"3"},
	})
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(q.filters.genres, []int64{1, 4, 6}) || !reflect.DeepEqual(q.filters.regions, []string{"Global", "Europe"}) {
		t.Errorf("lists: %+v", q.filters)
	}
	if *q.filters.priceMin != 500 || *q.filters.priceMax != 1250 {
		t.Errorf("prices: %d %d", *q.filters.priceMin, *q.filters.priceMax)
	}
	if q.order != "most_popular" || q.page != 3 || q.limit != 20 {
		t.Errorf("defaults: order %q page %d limit %d", q.order, q.page, q.limit)
	}

	if q, _ := parseStoreQuery(url.Values{"search": {"witcer"}}); q.order != "relevance" {
		t.Errorf("search should default to relevance, got %q", q.order)
	}
	if q, _ := parseStoreQuery(url.Values{"search": {"w"}, "order": {"relevance"}}); q.filters.search != "" || q.order != "most_popular" {
		t.Errorf("1-char search should be ignored: %+v %q", q.filters.search, q.order)
	}

	for _, bad := range []url.Values{
		{"genre": {"abc"}}, {"genre": {"-1"}}, {"order": {"p.id; DROP TABLE product"}},
		{"price_min": {"cheap"}}, {"page": {"0"}}, {"limit": {"500"}},
	} {
		if _, err := parseStoreQuery(bad); err == nil {
			t.Errorf("expected error for %v", bad)
		}
	}
}

func TestWhereNumbersPlaceholders(t *testing.T) {
	f := storeFilters{search: "witcher", genres: []int64{1}, regions: []string{"Global"}}
	cs := f.conditions()
	sql, args := where(cs, "", 1)
	want := "WHERE (p.name ILIKE $1 OR word_similarity($2, p.name) >= $3) AND p.region = ANY($4) AND " +
		"EXISTS (SELECT 1 FROM product_genre pg WHERE pg.product_id = p.id AND pg.genre_id = ANY($5))"
	if sql != want || len(args) != 5 {
		t.Errorf("got %q (%d args)", sql, len(args))
	}
	// Skipping a group drops its condition and keeps numbering contiguous.
	sql, args = where(cs, "region", 1)
	if len(args) != 4 || !reflect.DeepEqual(args[3], []int64{1}) {
		t.Errorf("skip region: %q %v", sql, args)
	}
}
