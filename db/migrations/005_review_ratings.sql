-- Detailed review ratings, like the reference review form: overall (the
-- existing "rating" column) plus gameplay, story, graphics and soundtrack,
-- each 1-5, and the nickname the review is published under. Safe to rerun.
-- Existing reviews get category ratings within one star of their overall
-- rating, and their author's name as nickname.
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/migrations/005_review_ratings.sql

BEGIN;

ALTER TABLE review ADD COLUMN IF NOT EXISTS gameplay   smallint;
ALTER TABLE review ADD COLUMN IF NOT EXISTS story      smallint;
ALTER TABLE review ADD COLUMN IF NOT EXISTS graphics   smallint;
ALTER TABLE review ADD COLUMN IF NOT EXISTS soundtrack smallint;
ALTER TABLE review ADD COLUMN IF NOT EXISTS nickname   text;

-- overall rating -1, 0 or +1, kept within 1..5
UPDATE review SET
  gameplay   = coalesce(gameplay,   least(5, greatest(1, rating + floor(random() * 3)::int - 1))),
  story      = coalesce(story,      least(5, greatest(1, rating + floor(random() * 3)::int - 1))),
  graphics   = coalesce(graphics,   least(5, greatest(1, rating + floor(random() * 3)::int - 1))),
  soundtrack = coalesce(soundtrack, least(5, greatest(1, rating + floor(random() * 3)::int - 1)));

UPDATE review r SET nickname = u.name FROM users u WHERE u.id = r.user_id AND r.nickname IS NULL;

ALTER TABLE review ALTER COLUMN gameplay   SET NOT NULL;
ALTER TABLE review ALTER COLUMN story      SET NOT NULL;
ALTER TABLE review ALTER COLUMN graphics   SET NOT NULL;
ALTER TABLE review ALTER COLUMN soundtrack SET NOT NULL;
ALTER TABLE review ALTER COLUMN nickname   SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'review_detail_ratings_check') THEN
    ALTER TABLE review ADD CONSTRAINT review_detail_ratings_check CHECK (
      gameplay BETWEEN 1 AND 5 AND story BETWEEN 1 AND 5 AND
      graphics BETWEEN 1 AND 5 AND soundtrack BETWEEN 1 AND 5);
  END IF;
END $$;

COMMIT;
