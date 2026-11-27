-- Auth: registration details on users, and a blacklist of logged-out JWTs. Safe to rerun.
-- Run:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f db/migrations/004_auth.sql

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE users ADD COLUMN IF NOT EXISTS get_promotions boolean NOT NULL DEFAULT false;

-- One row per logged-out token, keyed by its jti claim. Rows are only needed
-- until the token would have expired anyway; the backend prunes older ones.
CREATE TABLE IF NOT EXISTS revoked_token (
  jti        uuid PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS revoked_token_expires ON revoked_token (expires_at);

COMMIT;
