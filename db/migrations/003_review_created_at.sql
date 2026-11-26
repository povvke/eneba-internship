-- Review dates (shown on the product page). Safe to rerun.
-- Existing reviews get a random date within the last three years; new ones default to now().
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/migrations/003_review_created_at.sql

BEGIN;

ALTER TABLE review ADD COLUMN IF NOT EXISTS created_at timestamptz;

UPDATE review
SET created_at = now() - random() * interval '3 years'
WHERE created_at IS NULL;

ALTER TABLE review ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE review ALTER COLUMN created_at SET NOT NULL;

COMMIT;
