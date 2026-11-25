-- Cashback per offer (display only for now; nothing pays it out).
-- Random €0.50–€3.00, capped at 25% of the offer's effective price so cheap
-- games don't get absurd cashback. Safe to rerun: only fills offers still at 0.
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/migrations/002_offer_cashback.sql

BEGIN;

ALTER TABLE product_offer
  ADD COLUMN IF NOT EXISTS cashback_cents integer NOT NULL DEFAULT 0 CHECK (cashback_cents >= 0);

UPDATE product_offer
SET cashback_cents = least(50 + floor(random() * 251)::int,
                           (coalesce(sale_price_cents, price_cents) * 0.25)::int)
WHERE cashback_cents = 0;

COMMIT;
