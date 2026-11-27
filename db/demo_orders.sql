-- Demo order history for demo@example.com (password123), so /orders has
-- something to show before checkout exists. Only runs if that user has no orders.
-- Paid items get one of their offer's unsold license keys.
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/demo_orders.sql

DO $$
DECLARE
  uid      bigint;
  oid      bigint;
  item_id  bigint;
  st       text;
  n_items  int;
  off      record;
  total    int;
  i        int;
BEGIN
  SELECT id INTO uid FROM users WHERE email = 'demo@example.com';
  IF uid IS NULL OR EXISTS (SELECT 1 FROM orders WHERE user_id = uid) THEN
    RAISE NOTICE 'skipped: no demo user, or it already has orders';
    RETURN;
  END IF;

  FOR i IN 1..6 LOOP
    st := CASE WHEN i = 2 THEN 'pending' WHEN i = 5 THEN 'failed' ELSE 'paid' END;
    INSERT INTO orders (user_id, total_cents, status, payment_provider, payment_ref, created_at)
    VALUES (uid, 0, st, 'card', 'DEMO-' || i, now() - (i * 23 || ' days')::interval - random() * interval '1 day')
    RETURNING id INTO oid;

    total := 0;
    n_items := 1 + (i % 3);
    FOR off IN
      SELECT id, coalesce(sale_price_cents, price_cents) AS price
      FROM product_offer ORDER BY random() LIMIT n_items
    LOOP
      INSERT INTO order_item (order_id, offer_id, unit_price_cents, quantity)
      VALUES (oid, off.id, off.price, 1)
      RETURNING id INTO item_id;
      total := total + off.price;

      IF st = 'paid' THEN
        UPDATE license_key SET order_item_id = item_id
        WHERE id = (SELECT id FROM license_key WHERE offer_id = off.id AND order_item_id IS NULL LIMIT 1);
      END IF;
    END LOOP;

    UPDATE orders SET total_cents = total WHERE id = oid;
  END LOOP;
END $$;
