-- Record the staff account that placed a study order while viewing a doctor portal.
-- Apply with DATABASE_URL_UNPOOLED after 031_estudio_orden.sql.
--
-- A doctor login leaves created_by_user_id null. Staff impersonation stores the
-- staff user so the order stays attributed to the doctor and the actor is auditable.

ALTER TABLE avila.estudio_orden
  ADD COLUMN IF NOT EXISTS created_by_user_id uuid REFERENCES avila.app_user (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_created_by
  ON avila.estudio_orden (created_by_user_id)
  WHERE created_by_user_id IS NOT NULL;
