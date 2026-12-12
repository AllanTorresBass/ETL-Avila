-- In-app notifications for staff accounts, plus per-user opt-outs.
-- Apply with DATABASE_URL_UNPOOLED after 021_app_user_avatar.sql.

CREATE TABLE IF NOT EXISTS avila.notification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL CHECK (char_length(title) <= 200),
  body text CHECK (body IS NULL OR char_length(body) <= 500),
  href text CHECK (href IS NULL OR href LIKE '/%'),
  actor_id uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_notification_user_created
  ON avila.notification (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_avila_notification_unread
  ON avila.notification (user_id)
  WHERE read_at IS NULL;

-- A reminder or event is delivered once per person.
CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_notification_dedupe
  ON avila.notification (user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

-- Only opt-outs are stored: no row means the person wants that kind.
CREATE TABLE IF NOT EXISTS avila.notification_preference (
  user_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  kind text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind)
);
