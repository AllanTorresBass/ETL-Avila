-- Profile photo for each account. The image itself lives in the private Blob store;
-- only its pathname is kept here. Apply with DATABASE_URL_UNPOOLED after 020_security_hardening.sql.

ALTER TABLE avila.app_user ADD COLUMN IF NOT EXISTS avatar_pathname text;
ALTER TABLE avila.app_user ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz;
