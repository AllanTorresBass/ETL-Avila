-- Staff appointments. A cita is a plan, not a historical estudio or atención.
-- Apply with DATABASE_URL_UNPOOLED after 018_access_roles.sql.

CREATE TABLE IF NOT EXISTS avila.cita (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES avila.person (id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  place text NOT NULL CHECK (place IN ('hogar', 'consultorio')),
  status text NOT NULL DEFAULT 'solicitada' CHECK (
    status IN ('solicitada', 'confirmada', 'realizada', 'cancelada', 'no_asistio')
  ),
  medico_id uuid REFERENCES avila.medico (id) ON DELETE RESTRICT,
  estudio_tipo_code text REFERENCES avila.estudio_tipo (code) ON DELETE RESTRICT,
  exam_label text,
  atencion_id uuid REFERENCES avila.atencion (id) ON DELETE SET NULL,
  estudio_id uuid REFERENCES avila.estudio (id) ON DELETE SET NULL,
  created_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cita_time_order CHECK (ends_at > starts_at),
  CONSTRAINT cita_one_assignee CHECK (
    (medico_id IS NOT NULL AND estudio_tipo_code IS NULL)
    OR (medico_id IS NULL AND estudio_tipo_code IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_avila_cita_starts ON avila.cita (starts_at);
CREATE INDEX IF NOT EXISTS idx_avila_cita_person ON avila.cita (person_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_avila_cita_medico ON avila.cita (medico_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_avila_cita_estudio_tipo ON avila.cita (estudio_tipo_code, starts_at);
