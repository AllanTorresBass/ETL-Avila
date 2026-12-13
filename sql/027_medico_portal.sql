-- Doctor portal accounts. Kept apart from avila.app_user and avila.client_account
-- so a doctor credential can never be mistaken for staff or patient access.
-- Apply with DATABASE_URL_UNPOOLED after 026_staff_impersonation.sql.

CREATE TABLE IF NOT EXISTS avila.medico_account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id uuid NOT NULL UNIQUE REFERENCES avila.medico (id) ON DELETE CASCADE,
  -- Name-based login (dr + folded name). Not MPPS.
  login text NOT NULL UNIQUE CHECK (login ~ '^[a-z0-9]{4,40}$'),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  -- NULL means the doctor still uses the shared initial password from env.
  password_changed_at timestamptz,
  last_login_at timestamptz,
  created_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS avila.medico_session (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES avila.medico_account (id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  -- Staff who opened this portal session as the doctor. NULL for a real doctor login.
  impersonated_by uuid REFERENCES avila.app_user (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_medico_session_account ON avila.medico_session (account_id);
CREATE INDEX IF NOT EXISTS idx_avila_medico_session_expires ON avila.medico_session (expires_at);
CREATE INDEX IF NOT EXISTS idx_avila_medico_session_impersonator
  ON avila.medico_session (impersonated_by)
  WHERE impersonated_by IS NOT NULL;

-- Audit when staff opens or leaves a doctor's portal view.
CREATE TABLE IF NOT EXISTS avila.medico_impersonation_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES avila.medico_account (id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('start', 'stop')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_medico_impersonation_actor
  ON avila.medico_impersonation_event (actor_id, created_at DESC);
