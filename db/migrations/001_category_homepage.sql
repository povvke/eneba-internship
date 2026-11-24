-- Homepage categories: names, icons and display order.
-- Safe to rerun. Keeps existing ids so product.category_id stays valid:
--   'Games' (all products) is updated in place, 'Gift Cards' is renamed to
--   'eGift Cards', 'Software' and 'Subscriptions' are kept, the rest are added.
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/migrations/001_category_homepage.sql

BEGIN;

ALTER TABLE category ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

UPDATE category SET name = 'eGift Cards'
WHERE name = 'Gift Cards'
  AND NOT EXISTS (SELECT 1 FROM category WHERE name = 'eGift Cards');

INSERT INTO category (name, icon, sort_order) VALUES
  ('Games',         'games',        1),
  ('Gaming eCards', 'ecard',        2),
  ('eGift Cards',   'gift',         3),
  ('E-money',       'money',        4),
  ('PC',            'pc',           5),
  ('Console',       'console',      6),
  ('Mobile games',  'mobile',       7),
  ('Music',         'music',        8),
  ('Streaming',     'streaming',    9),
  ('DLCs',          'dlc',         10),
  ('Pre-orders',    'preorder',    11),
  ('Cheap games',   'cheap',       12),
  ('Software',      'software',    13),
  ('Subscriptions', 'subscription', 14)
ON CONFLICT (name) DO UPDATE
  SET icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

COMMIT;
