-- Physician study orders after a consult.
-- Apply with DATABASE_URL_UNPOOLED after 030_estudio_desk.sql.
--
-- A consult cita stays assigned to the doctor. A study cita stays assigned to
-- the department. The order is the link: who ordered which studies for which
-- patient, and which study cita reception later booked.

CREATE TABLE IF NOT EXISTS avila.estudio_orden (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES avila.person (id) ON DELETE RESTRICT,
  medico_id uuid NOT NULL REFERENCES avila.medico (id) ON DELETE RESTRICT,
  consult_cita_id uuid NOT NULL REFERENCES avila.cita (id) ON DELETE RESTRICT,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_medico
  ON avila.estudio_orden (medico_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_consult
  ON avila.estudio_orden (consult_cita_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_person
  ON avila.estudio_orden (person_id, created_at DESC);

CREATE TABLE IF NOT EXISTS avila.estudio_orden_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  orden_id uuid NOT NULL REFERENCES avila.estudio_orden (id) ON DELETE CASCADE,
  estudio_tipo_code text NOT NULL REFERENCES avila.estudio_tipo (code) ON DELETE RESTRICT,
  exam_code text,
  exam_label text,
  cita_id uuid REFERENCES avila.cita (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'agendada', 'cancelada')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_item_orden
  ON avila.estudio_orden_item (orden_id, created_at);
CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_item_status
  ON avila.estudio_orden_item (status, created_at);
CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_item_cita
  ON avila.estudio_orden_item (cita_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_avila_estudio_orden_item_live
  ON avila.estudio_orden_item (orden_id, estudio_tipo_code, coalesce(exam_label, ''))
  WHERE status <> 'cancelada';
