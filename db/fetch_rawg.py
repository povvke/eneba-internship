#!/usr/bin/env python3
"""
Pull popular games from RAWG and write db/products.sql.

    RAWG_KEY=xxxx python3 db/fetch_rawg.py [count]     # default 200

Each game becomes exactly one product: one platform picked from the ones it
exists on among PC / PlayStation / Xbox / Nintendo, and one region. No game
appears twice. RAWG_KEY is read from the environment, or from .env.local /
.env in the repo root. Stdlib only, no pip install needed.
"""
import json
import os
import random
import sys
import time
import urllib.parse
import urllib.request

API = "https://api.rawg.io/api"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.sql")

# RAWG parent platform slug -> list of (our platform name, weight)
PLATFORM_MAP = {
    "pc": [("Steam", 80), ("Epic Games", 20)],
    "playstation": [("PlayStation", 100)],
    "xbox": [("Xbox", 100)],
    "nintendo": [("Nintendo Switch", 100)],
}
REGIONS = ["Global", "Europe", "North America"]
REGION_WEIGHTS = [60, 25, 15]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_key():
    """Use RAWG_KEY from the environment, else from .env.local / .env."""
    if os.environ.get("RAWG_KEY"):
        return
    for name in (".env.local", ".env"):
        path = os.path.join(ROOT, name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            for line in f:
                k, sep, v = line.strip().partition("=")
                if sep and k.strip() == "RAWG_KEY" and v.strip():
                    os.environ["RAWG_KEY"] = v.strip().strip('"').strip("'")
                    return


def get(path, **params):
    params["key"] = os.environ["RAWG_KEY"]
    url = f"{API}{path}?{urllib.parse.urlencode(params)}"
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.load(r)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(1 + attempt * 2)


def q(v):
    """SQL string literal (or NULL)."""
    if v is None:
        return "NULL"
    return "'" + str(v).replace("\x00", "").replace("'", "''") + "'"


def text_array(items):
    return "ARRAY[" + ", ".join(q(i) for i in items) + "]::text[]"


def fetch_games(count):
    games, page = [], 1
    while len(games) < count:
        data = get("/games", page_size=40, page=page, ordering="-added")
        games += data["results"]
        if not data.get("next"):
            break
        page += 1
    return games[:count]


def pc_requirements(detail):
    for p in detail.get("platforms") or []:
        if p["platform"]["slug"] == "pc" and p.get("requirements"):
            req = {k: v for k, v in p["requirements"].items() if v}
            return req or None
    return None


def main():
    load_key()
    if not os.environ.get("RAWG_KEY"):
        sys.exit("Set RAWG_KEY in the environment or in .env.local (free key: https://rawg.io/apidocs)")
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    random.seed(42)  # same output every run

    games = fetch_games(count)
    lines = ["BEGIN;"]
    pid = 0

    for i, g in enumerate(games, 1):
        slugs = [p["platform"]["slug"] for p in g.get("parent_platforms") or []]
        available = [s for s in slugs if s in PLATFORM_MAP]
        if not available:
            continue

        detail = get(f"/games/{g['id']}")
        time.sleep(0.05)
        print(f"[{i}/{len(games)}] {g['name']}", file=sys.stderr)

        cover = g.get("background_image")
        images = [s["image"] for s in g.get("short_screenshots") or [] if s["image"] != cover]
        requirements = pc_requirements(detail)
        other = {
            "developers": [d["name"] for d in detail.get("developers") or []],
            "publishers": [d["name"] for d in detail.get("publishers") or []],
            "esrb": (detail.get("esrb_rating") or {}).get("name"),
            "metacritic": detail.get("metacritic"),
            "website": detail.get("website") or None,
        }
        genres = [x["name"] for x in g.get("genres") or []]

        # One product per game: a single platform and region.
        for slug in [random.choice(available)]:
            names, weights = zip(*PLATFORM_MAP[slug])
            platform = random.choices(names, weights)[0]
            region = random.choices(REGIONS, REGION_WEIGHTS)[0]
            system = "(SELECT id FROM system WHERE name = 'Windows')" if slug == "pc" else "NULL"
            released = f"{q(g['released'])}::date" if g.get("released") else "NULL"
            req_sql = f"{q(json.dumps(requirements))}::jsonb" if requirements else "NULL"

            pid += 1
            lines.append(
                "INSERT INTO product (id, category_id, platform_id, system_id, name, region, featured, "
                "description, requirements, other_details, images, cover, times_bought, release_date) VALUES ("
                f"{pid}, "
                "(SELECT id FROM category WHERE name = 'Games'), "
                f"(SELECT id FROM platform WHERE name = {q(platform)}), "
                f"{system}, {q(g['name'])}, {q(region)}, {str(random.random() < 0.1).lower()}, "
                f"{q(detail.get('description_raw') or None)}, {req_sql}, "
                f"{q(json.dumps(other))}::jsonb, {text_array(images)}, {q(cover)}, "
                f"{random.randint(0, 800)}, {released});"
            )
            if genres:
                in_list = ", ".join(q(x) for x in genres)
                lines.append(
                    "INSERT INTO product_genre (product_id, genre_id) "
                    f"SELECT {pid}, id FROM genre WHERE name IN ({in_list});"
                )

    lines.append("SELECT setval(pg_get_serial_sequence('product', 'id'), (SELECT max(id) FROM product));")
    lines.append("COMMIT;")

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Wrote {pid} products to {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
