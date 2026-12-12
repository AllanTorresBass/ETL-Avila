-- Client (patient) portal accounts. Kept apart from avila.app_user so a client
-- credential can never be mistaken for a staff one.
-- Apply with DATABASE_URL_UNPOOLED after 022_notifications.sql.

CREATE TABLE IF NOT EXISTS avila.client_account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL UNIQUE REFERENCES avila.person (id) ON DELETE CASCADE,
  -- Normalised document number the client types to sign in.
  login text NOT NULL UNIQUE CHECK (login ~ '^[a-z0-9]{4,20}$'),
  -- NULL until the client activates the account with an invitation.
  password_hash text,
  active boolean NOT NULL DEFAULT true,
  activated_at timestamptz,
  last_login_at timestamptz,
  created_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One-time activation links. Only the SHA-256 of the token is stored.
CREATE TABLE IF NOT EXISTS avila.client_invite (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES avila.client_account (id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_client_invite_client ON avila.client_invite (client_id);

CREATE TABLE IF NOT EXISTS avila.client_session (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES avila.client_account (id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_client_session_client ON avila.client_session (client_id);
CREATE INDEX IF NOT EXISTS idx_avila_client_session_expires ON avila.client_session (expires_at);
