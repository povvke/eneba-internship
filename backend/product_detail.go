package main

import (
	"context"
	"encoding/json"
	"errors"
	"html"
	"log"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// ---------- Shared product card query (home sections, similar products) ----------

// productCard is the shape every product card in the UI uses.
type productCard struct {
	ID            int64   `json:"id"`
	Name          string  `json:"name"`
	Platform      string  `json:"platform"`
	Region        string  `json:"region"`
	Cover         *string `json:"cover"`
	PriceCents    int     `json:"priceCents"`
	OldPriceCents *int    `json:"oldPriceCents"`
	// Cashback is either an amount (>= €1) or a percentage of the
	// price (under €1); the other field is null. Both null = none.
	CashbackCents   *int `json:"cashbackCents"`
	CashbackPercent *int `json:"cashbackPercent"`
	// The offer the card shows (its cheapest), so "Add to cart" can add it.
	OfferID int64      `json:"offerId"`
	Seller  cardSeller `json:"seller"`
}

type cardSeller struct {
	ID     int64   `json:"id"`
	Name   string  `json:"name"`
	Avatar *string `json:"avatar"`
}

// productCardSelect selects card columns for product p using its cheapest
// offer o. Callers append WHERE / ORDER BY / LIMIT.
const productCardSelect = `
	SELECT p.id, p.name, pl.name, p.region, p.cover,
	       coalesce(o.sale_price_cents, o.price_cents) AS price_cents,
	       CASE WHEN o.sale_price_cents IS NOT NULL THEN o.price_cents END AS old_price_cents,
	       o.cashback_cents, o.id, cs.id, cs.name, cs.avatar
	FROM product p
	JOIN platform pl ON pl.id = p.platform_id
	JOIN LATERAL (
		SELECT id, seller_id, price_cents, sale_price_cents, cashback_cents
		FROM product_offer
		WHERE product_id = p.id
		ORDER BY coalesce(sale_price_cents, price_cents), id
		LIMIT 1
	) o ON true
	JOIN seller cs ON cs.id = o.seller_id`

func scanProductCards(rows pgx.Rows) ([]productCard, error) {
	defer rows.Close()
	cards := []productCard{}
	for rows.Next() {
		var c productCard
		var cashback int
		if err := rows.Scan(&c.ID, &c.Name, &c.Platform, &c.Region, &c.Cover, &c.PriceCents, &c.OldPriceCents, &cashback,
			&c.OfferID, &c.Seller.ID, &c.Seller.Name, &c.Seller.Avatar); err != nil {
			return nil, err
		}
		c.CashbackCents, c.CashbackPercent = cashbackDisplay(cashback, c.PriceCents)
		cards = append(cards, c)
	}
	return cards, rows.Err()
}

// ---------- Product detail ----------

type sellerInfo struct {
	ID        int64    `json:"id"`
	Name      string   `json:"name"`
	Verified  bool     `json:"verified"`
	Rating    *float64 `json:"rating"` // 0–5
	SaleCount int      `json:"saleCount"`
	Avatar    *string  `json:"avatar"`
}

type offer struct {
	ID              int64      `json:"id"`
	Seller          sellerInfo `json:"seller"`
	PriceCents      int        `json:"priceCents"`    // what the buyer pays
	OldPriceCents   *int       `json:"oldPriceCents"` // list price when on sale
	CashbackCents   *int       `json:"cashbackCents"`
	CashbackPercent *int       `json:"cashbackPercent"`
	cashbackRaw     int
}

type review struct {
	ID        int64         `json:"id"`
	User      string        `json:"user"` // the nickname the review was published under
	Avatar    *string       `json:"avatar"`
	Text      *string       `json:"text"`
	Language  *string       `json:"language"`
	Rating    int           `json:"rating"` // overall
	Details   reviewDetails `json:"details"`
	Score     int           `json:"score"` // sum of +1 / -1 votes
	CreatedAt time.Time     `json:"createdAt"`
}

// reviewDetails are the per-category ratings (1-5) next to the overall one.
type reviewDetails struct {
	Gameplay   int `json:"gameplay"`
	Story      int `json:"story"`
	Graphics   int `json:"graphics"`
	Soundtrack int `json:"soundtrack"`
}

type reqRow struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type productDetail struct {
	ID          int64      `json:"id"`
	Name        string     `json:"name"`
	Region      string     `json:"region"`
	Description *string    `json:"description"`
	Cover       *string    `json:"cover"`
	Images      []string   `json:"images"`
	ReleaseDate *time.Time `json:"releaseDate"`
	TimesBought int        `json:"timesBought"`
	Likes       int        `json:"likes"`
	Category    struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	} `json:"category"`
	Platform struct {
		ID    int64   `json:"id"`
		Name  string  `json:"name"`
		Guide *string `json:"guide"`
	} `json:"platform"`
	System *string `json:"system"` // Windows / macOS / Linux, null for consoles
	Genres []struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	} `json:"genres"`
	Requirements struct {
		Minimum     []reqRow `json:"minimum"`
		Recommended []reqRow `json:"recommended"`
	} `json:"requirements"`
	Details struct {
		Developers []string `json:"developers"`
		Publishers []string `json:"publishers"`
		AgeRating  *string  `json:"ageRating"`
		Metacritic *int     `json:"metacritic"`
		Website    *string  `json:"website"`
	} `json:"details"`
	Offers         []offer `json:"offers"` // cheapest first
	BestCashbackID *int64  `json:"bestCashbackOfferId"`
	ReviewSummary  struct {
		Count        int     `json:"count"`
		Average      float64 `json:"average"`
		Distribution [5]int  `json:"distribution"` // index 0 = 1 star … 4 = 5 stars
		// Average per category (0 when there are no reviews)
		Categories struct {
			Gameplay   float64 `json:"gameplay"`
			Story      float64 `json:"story"`
			Graphics   float64 `json:"graphics"`
			Soundtrack float64 `json:"soundtrack"`
		} `json:"categories"`
	} `json:"reviewSummary"`
	Reviews []review `json:"reviews"` // most helpful first
}

var errNotFound = errors.New("not found")

func loadProductDetail(ctx context.Context, pool *pgxpool.Pool, id int64) (*productDetail, error) {
	d := &productDetail{Images: []string{}, Offers: []offer{}, Reviews: []review{}}
	d.Genres = []struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}{}

	var reqJSON, otherJSON []byte
	err := pool.QueryRow(ctx, `
		SELECT p.id, p.name, p.region, p.description, p.cover, p.images, p.release_date, p.times_bought,
		       (SELECT count(*) FROM user_liked_product l WHERE l.product_id = p.id),
		       c.id, c.name, pl.id, pl.name, g.description, s.name,
		       p.requirements, p.other_details
		FROM product p
		JOIN category c ON c.id = p.category_id
		JOIN platform pl ON pl.id = p.platform_id
		LEFT JOIN guide g ON g.id = pl.guide_id
		LEFT JOIN system s ON s.id = p.system_id
		WHERE p.id = $1`, id).Scan(
		&d.ID, &d.Name, &d.Region, &d.Description, &d.Cover, &d.Images, &d.ReleaseDate, &d.TimesBought,
		&d.Likes, &d.Category.ID, &d.Category.Name, &d.Platform.ID, &d.Platform.Name, &d.Platform.Guide, &d.System,
		&reqJSON, &otherJSON)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, errNotFound
	}
	if err != nil {
		return nil, err
	}

	// Requirements: RAWG free text → label/value rows.
	if len(reqJSON) > 0 {
		var req struct{ Minimum, Recommended string }
		if err := json.Unmarshal(reqJSON, &req); err == nil {
			min, recFromMin := splitRecommended(req.Minimum)
			d.Requirements.Minimum = parseRequirements(min)
			rec := req.Recommended
			if rec == "" {
				rec = recFromMin
			}
			d.Requirements.Recommended = parseRequirements(rec)
		}
	}
	if len(otherJSON) > 0 {
		var o struct {
			Developers []string `json:"developers"`
			Publishers []string `json:"publishers"`
			Esrb       *string  `json:"esrb"`
			Metacritic *int     `json:"metacritic"`
			Website    *string  `json:"website"`
		}
		if err := json.Unmarshal(otherJSON, &o); err == nil {
			d.Details.Developers, d.Details.Publishers = o.Developers, o.Publishers
			d.Details.AgeRating, d.Details.Metacritic, d.Details.Website = o.Esrb, o.Metacritic, o.Website
		}
	}

	// Genres
	rows, err := pool.Query(ctx, `
		SELECT g.id, g.name FROM product_genre pg JOIN genre g ON g.id = pg.genre_id
		WHERE pg.product_id = $1 ORDER BY g.name`, id)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var g struct {
			ID   int64  `json:"id"`
			Name string `json:"name"`
		}
		if err := rows.Scan(&g.ID, &g.Name); err != nil {
			rows.Close()
			return nil, err
		}
		d.Genres = append(d.Genres, g)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Offers, cheapest first
	rows, err = pool.Query(ctx, `
		SELECT o.id, s.id, s.name, s.verified, s.rating::float8, s.sale_count, s.avatar,
		       coalesce(o.sale_price_cents, o.price_cents),
		       CASE WHEN o.sale_price_cents IS NOT NULL THEN o.price_cents END,
		       o.cashback_cents
		FROM product_offer o JOIN seller s ON s.id = o.seller_id
		WHERE o.product_id = $1
		ORDER BY coalesce(o.sale_price_cents, o.price_cents), o.id`, id)
	if err != nil {
		return nil, err
	}
	best := -1
	for rows.Next() {
		var of offer
		if err := rows.Scan(&of.ID, &of.Seller.ID, &of.Seller.Name, &of.Seller.Verified, &of.Seller.Rating,
			&of.Seller.SaleCount, &of.Seller.Avatar, &of.PriceCents, &of.OldPriceCents, &of.cashbackRaw); err != nil {
			rows.Close()
			return nil, err
		}
		of.CashbackCents, of.CashbackPercent = cashbackDisplay(of.cashbackRaw, of.PriceCents)
		d.Offers = append(d.Offers, of)
		if best < 0 || of.cashbackRaw > d.Offers[best].cashbackRaw {
			best = len(d.Offers) - 1
		}
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if best >= 0 && d.Offers[best].cashbackRaw > 0 {
		d.BestCashbackID = &d.Offers[best].ID
	}

	// Review summary
	rows, err = pool.Query(ctx, `SELECT rating, count(*) FROM review WHERE product_id = $1 GROUP BY rating`, id)
	if err != nil {
		return nil, err
	}
	total := 0
	for rows.Next() {
		var rating, n int
		if err := rows.Scan(&rating, &n); err != nil {
			rows.Close()
			return nil, err
		}
		if rating >= 1 && rating <= 5 {
			d.ReviewSummary.Distribution[rating-1] = n
			d.ReviewSummary.Count += n
			total += rating * n
		}
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if d.ReviewSummary.Count > 0 {
		d.ReviewSummary.Average = float64(total) / float64(d.ReviewSummary.Count)
		c := &d.ReviewSummary.Categories
		if err := pool.QueryRow(ctx, `
			SELECT avg(gameplay)::float8, avg(story)::float8, avg(graphics)::float8, avg(soundtrack)::float8
			FROM review WHERE product_id = $1`, id).Scan(&c.Gameplay, &c.Story, &c.Graphics, &c.Soundtrack); err != nil {
			return nil, err
		}
	}

	// Reviews, most helpful first
	rows, err = pool.Query(ctx, `
		SELECT r.id, r.nickname, u.avatar, r.text, r.language, r.rating,
		       r.gameplay, r.story, r.graphics, r.soundtrack,
		       coalesce((SELECT sum(v.value) FROM review_vote v WHERE v.review_id = r.id), 0)::int AS score,
		       r.created_at
		FROM review r JOIN users u ON u.id = r.user_id
		WHERE r.product_id = $1
		ORDER BY score DESC, r.created_at DESC
		LIMIT 50`, id)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var rv review
		if err := rows.Scan(&rv.ID, &rv.User, &rv.Avatar, &rv.Text, &rv.Language, &rv.Rating,
			&rv.Details.Gameplay, &rv.Details.Story, &rv.Details.Graphics, &rv.Details.Soundtrack,
			&rv.Score, &rv.CreatedAt); err != nil {
			rows.Close()
			return nil, err
		}
		d.Reviews = append(d.Reviews, rv)
	}
	rows.Close()
	return d, rows.Err()
}

// parseProductID reads {id} from the path; ok=false means respond 400.
func parseProductID(r *http.Request) (int64, bool) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	return id, err == nil && id > 0
}

func productDetailHandler(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseProductID(r)
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid product id"})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		d, err := loadProductDetail(ctx, pool, id)
		if errors.Is(err, errNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "product not found"})
			return
		}
		if err != nil {
			log.Printf("product %d: %v", id, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, d)
	}
}

// similarProductsHandler returns products sharing the most genres with {id}
// ("Gamers also viewed"), most overlap then most bought first.
func similarProductsHandler(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseProductID(r)
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid product id"})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()

		rows, err := pool.Query(ctx, productCardSelect+`
			LEFT JOIN LATERAL (
				SELECT count(*) AS shared
				FROM product_genre a JOIN product_genre b ON a.genre_id = b.genre_id
				WHERE a.product_id = $1 AND b.product_id = p.id
			) g ON true
			WHERE p.id <> $1
			ORDER BY g.shared DESC, p.times_bought DESC, p.id
			LIMIT 12`, id)
		if err != nil {
			log.Printf("similar %d: %v", id, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		cards, err := scanProductCards(rows)
		if err != nil {
			log.Printf("similar %d scan: %v", id, err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "database unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, cards)
	}
}

// ---------- Requirements parsing ----------

var (
	recommendedSplit = regexp.MustCompile(`(?i)\bRecommended\s*:`)
	headingPrefix    = regexp.MustCompile(`(?i)^\s*(minimum|recommended)\s*:\s*`)
	// Known RAWG/Steam labels, matched wherever they appear (newlines are not reliable).
	// Longest first, so "Video Card Memory" wins over "Video Card" and "Video".
	reqLabel = regexp.MustCompile(`(?i)(Available Storage Space|Other Requirements|Video Card Memory|Screen Resolution|Operating System|Hard Drive Space|Additional Notes|DirectX Version|Hard Disk Space|Supported OS|Video Memory|Peripherals|Video Card|Hard Drive|Disk Space|Sound Card|VR Support|Resolution|Processor|Graphics|DirectX®|Direct X|Internet|Controls|DirectX|Network|Storage|Display|Memory|Video|Sound|Notes|VRAM|Note|CPU|RAM|GPU|HDD|OS)\s*\*?\s*:`)
)

// display names, mirroring the reference page's table
var reqLabelNames = map[string]string{
	"supported os": "System requirements", "os": "System requirements", "operating system": "System requirements",
	"processor": "Processor", "cpu": "Processor",
	"memory": "Memory", "ram": "Memory",
	"graphics": "Graphics", "video card": "Graphics", "video": "Graphics", "gpu": "Graphics",
	"video card memory": "Video memory", "video memory": "Video memory", "vram": "Video memory",
	"directx": "DirectX", "directx®": "DirectX", "directx version": "DirectX", "direct x": "DirectX",
	"network": "Network", "internet": "Network",
	"storage": "Storage", "hard drive": "Storage", "hard disk space": "Storage", "hard drive space": "Storage",
	"disk space": "Storage", "available storage space": "Storage", "hdd": "Storage",
	"sound card": "Sound card", "sound": "Sound card",
	"vr support":       "VR support",
	"additional notes": "Additional notes", "notes": "Additional notes", "note": "Additional notes",
	"other requirements": "Other requirements", "peripherals": "Peripherals", "controls": "Controls",
	"display": "Display", "screen resolution": "Display", "resolution": "Display",
}

// splitRecommended separates "…Recommended: …" embedded in a minimum string.
func splitRecommended(s string) (minimum, recommended string) {
	if loc := recommendedSplit.FindStringIndex(s); loc != nil && loc[0] > 0 {
		return s[:loc[0]], s[loc[0]:]
	}
	return s, ""
}

// parseRequirements turns RAWG's free-text requirements into label/value rows.
// Text before the first label (e.g. "Requires a 64-bit processor…") becomes a
// "Notes" row; text with no labels at all becomes a single "Requirements" row.
func parseRequirements(s string) []reqRow {
	s = strings.TrimSpace(html.UnescapeString(s))
	s = headingPrefix.ReplaceAllString(s, "")
	s = strings.TrimSpace(s)
	if s == "" {
		return nil
	}
	clean := func(v string) string { return strings.Trim(strings.Join(strings.Fields(v), " "), " ,;") }

	locs := reqLabel.FindAllStringSubmatchIndex(s, -1)
	if len(locs) == 0 {
		return []reqRow{{Label: "Requirements", Value: clean(s)}}
	}
	rows := []reqRow{}
	if lead := clean(s[:locs[0][0]]); lead != "" {
		rows = append(rows, reqRow{Label: "Notes", Value: lead})
	}
	for i, loc := range locs {
		end := len(s)
		if i+1 < len(locs) {
			end = locs[i+1][0]
		}
		label := reqLabelNames[strings.ToLower(s[loc[2]:loc[3]])]
		if label == "" {
			label = s[loc[2]:loc[3]]
		}
		if v := clean(s[loc[1]:end]); v != "" {
			rows = append(rows, reqRow{Label: label, Value: v})
		}
	}
	return rows
}
