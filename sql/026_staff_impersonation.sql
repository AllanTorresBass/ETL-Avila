-- A super admin can open the reader as another staff account.
-- Apply with DATABASE_URL_UNPOOLED after 025_medico_contact.sql.
--
-- app_session.user_id stays the person who signed in.
-- act_as_user_id is the staff account they are viewing.
-- A patient is not an app_user, so a later client impersonation must not reuse this column.

ALTER TABLE avila.app_session
  ADD COLUMN IF NOT EXISTS act_as_user_id uuid REFERENCES avila.app_user (id) ON DELETE SET NULL;

ALTER TABLE avila.app_session DROP CONSTRAINT IF EXISTS app_session_act_as_not_self;

ALTER TABLE avila.app_session
  ADD CONSTRAINT app_session_act_as_not_self
  CHECK (act_as_user_id IS NULL OR act_as_user_id <> user_id);

CREATE INDEX IF NOT EXISTS app_session_act_as_idx
  ON avila.app_session (act_as_user_id)
  WHERE act_as_user_id IS NOT NULL;

INSERT INTO avila.app_permission (code, area, name_es, sort_order) VALUES
  ('users.impersonate', 'Acceso', 'Entrar como otra cuenta', 140)
ON CONFLICT (code) DO UPDATE
  SET area = EXCLUDED.area,
      name_es = EXCLUDED.name_es,
      sort_order = EXCLUDED.sort_order;

INSERT INTO avila.app_role_permission (role_code, permission_code)
VALUES ('super_admin', 'users.impersonate')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS avila.app_impersonation_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('start', 'stop')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_impersonation_event_actor_idx
  ON avila.app_impersonation_event (actor_id, created_at DESC);
