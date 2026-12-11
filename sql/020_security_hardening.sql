-- Sign-in throttling and race-free doctor scheduling.
-- Apply with DATABASE_URL_UNPOOLED after 019_cita.sql.

-- One row per sign-in attempt. The app counts recent rows per email and per IP.
CREATE TABLE IF NOT EXISTS avila.login_attempt (
  id bigserial PRIMARY KEY,
  email_key text NOT NULL,
  ip text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS login_attempt_email_idx ON avila.login_attempt (email_key, attempted_at);
CREATE INDEX IF NOT EXISTS login_attempt_ip_idx ON avila.login_attempt (ip, attempted_at);

-- A doctor cannot hold two active citas that overlap. The advisory lock serializes
-- concurrent writers for the same doctor, so the check and the write cannot interleave.
CREATE OR REPLACE FUNCTION avila.cita_guard_doctor_overlap() RETURNS trigger AS $$
DECLARE
  clash text;
BEGIN
  IF NEW.medico_id IS NULL OR NEW.status NOT IN ('solicitada', 'confirmada') THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.medico_id::text, 0));

  SELECT to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI')
  INTO clash
  FROM avila.cita c
  WHERE c.medico_id = NEW.medico_id
    AND c.id <> NEW.id
    AND c.status IN ('solicitada', 'confirmada')
    AND c.starts_at < NEW.ends_at
    AND c.ends_at > NEW.starts_at
  ORDER BY c.starts_at
  LIMIT 1;

  IF clash IS NOT NULL THEN
    RAISE EXCEPTION 'cita_doctor_overlap' USING ERRCODE = '23P01', DETAIL = clash;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS cita_guard_doctor_overlap ON avila.cita;
CREATE TRIGGER cita_guard_doctor_overlap
  BEFORE INSERT OR UPDATE OF medico_id, starts_at, ends_at, status ON avila.cita
  FOR EACH ROW EXECUTE FUNCTION avila.cita_guard_doctor_overlap();
