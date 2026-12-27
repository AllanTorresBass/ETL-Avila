-- Consult care: medical instructions, Ávila treatments, and draft study orders.
-- Apply with DATABASE_URL_UNPOOLED after 032_estudio_orden_actor.sql.
--
-- A physician writes on a confirmed or completed consult. Drafts stay on that
-- consult. Publishing makes the latest plan visible to staff and the patient.
-- Reception still books study citas from published pendiente items.

-- ---------------------------------------------------------------------------
-- Study orders: draft until the physician publishes.
-- ---------------------------------------------------------------------------

ALTER TABLE avila.estudio_orden
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'publicada';

ALTER TABLE avila.estudio_orden
  DROP CONSTRAINT IF EXISTS estudio_orden_status_check;

ALTER TABLE avila.estudio_orden
  ADD CONSTRAINT estudio_orden_status_check
  CHECK (status IN ('borrador', 'publicada'));

ALTER TABLE avila.estudio_orden
  ADD COLUMN IF NOT EXISTS published_at timestamptz;

UPDATE avila.estudio_orden
SET published_at = created_at
WHERE status = 'publicada' AND published_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_estudio_orden_draft
  ON avila.estudio_orden (consult_cita_id)
  WHERE status = 'borrador';

CREATE INDEX IF NOT EXISTS idx_avila_estudio_orden_status
  ON avila.estudio_orden (status, created_at DESC);

-- ---------------------------------------------------------------------------
-- Medical instructions
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS avila.consult_indicacion (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consult_cita_id uuid NOT NULL REFERENCES avila.cita (id) ON DELETE RESTRICT,
  person_id uuid NOT NULL REFERENCES avila.person (id) ON DELETE RESTRICT,
  medico_id uuid NOT NULL REFERENCES avila.medico (id) ON DELETE RESTRICT,
  body text NOT NULL DEFAULT '',
  warning_signs text,
  follow_up text,
  status text NOT NULL DEFAULT 'borrador'
    CHECK (status IN ('borrador', 'publicada', 'reemplazada')),
  published_at timestamptz,
  created_by_user_id uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT consult_indicacion_body_len CHECK (char_length(body) <= 4000),
  CONSTRAINT consult_indicacion_warning_len CHECK (warning_signs IS NULL OR char_length(warning_signs) <= 2000),
  CONSTRAINT consult_indicacion_follow_len CHECK (follow_up IS NULL OR char_length(follow_up) <= 2000)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_consult_indicacion_draft
  ON avila.consult_indicacion (consult_cita_id)
  WHERE status = 'borrador';

CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_consult_indicacion_live
  ON avila.consult_indicacion (consult_cita_id)
  WHERE status = 'publicada';

CREATE INDEX IF NOT EXISTS idx_avila_consult_indicacion_person
  ON avila.consult_indicacion (person_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_avila_consult_indicacion_medico
  ON avila.consult_indicacion (medico_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Treatment catalog and orders
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS avila.tratamiento_catalogo (
  code text PRIMARY KEY,
  name_es text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  hidden boolean NOT NULL DEFAULT false
);

INSERT INTO avila.tratamiento_catalogo (code, name_es, sort_order)
VALUES
  ('via_oral', 'Vía oral', 10),
  ('intramuscular', 'Intramuscular', 20),
  ('endovenosa', 'Endovenosa', 30),
  ('nebulizacion', 'Nebulización', 40),
  ('hidratacion', 'Hidratación', 50),
  ('enfermeria_hogar', 'Enfermería en el hogar', 60)
ON CONFLICT (code) DO UPDATE
SET name_es = EXCLUDED.name_es,
    sort_order = EXCLUDED.sort_order;

CREATE TABLE IF NOT EXISTS avila.tratamiento_orden (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES avila.person (id) ON DELETE RESTRICT,
  medico_id uuid NOT NULL REFERENCES avila.medico (id) ON DELETE RESTRICT,
  consult_cita_id uuid NOT NULL REFERENCES avila.cita (id) ON DELETE RESTRICT,
  notes text,
  status text NOT NULL DEFAULT 'borrador'
    CHECK (status IN ('borrador', 'publicada')),
  published_at timestamptz,
  created_by_user_id uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tratamiento_orden_notes_len CHECK (notes IS NULL OR char_length(notes) <= 500)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_tratamiento_orden_draft
  ON avila.tratamiento_orden (consult_cita_id)
  WHERE status = 'borrador';

CREATE INDEX IF NOT EXISTS idx_avila_tratamiento_orden_medico
  ON avila.tratamiento_orden (medico_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avila_tratamiento_orden_consult
  ON avila.tratamiento_orden (consult_cita_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avila_tratamiento_orden_person
  ON avila.tratamiento_orden (person_id, created_at DESC);

CREATE TABLE IF NOT EXISTS avila.tratamiento_orden_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  orden_id uuid NOT NULL REFERENCES avila.tratamiento_orden (id) ON DELETE CASCADE,
  route_code text NOT NULL REFERENCES avila.tratamiento_catalogo (code) ON DELETE RESTRICT,
  label text NOT NULL,
  dose_text text,
  frequency_text text,
  duration_text text,
  place text NOT NULL CHECK (place IN ('hogar', 'consultorio')),
  notes text,
  status text NOT NULL DEFAULT 'borrador'
    CHECK (status IN ('borrador', 'pendiente', 'en_curso', 'aplicado', 'cancelada')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tratamiento_item_label_len CHECK (char_length(label) BETWEEN 1 AND 200),
  CONSTRAINT tratamiento_item_dose_len CHECK (dose_text IS NULL OR char_length(dose_text) <= 120),
  CONSTRAINT tratamiento_item_freq_len CHECK (frequency_text IS NULL OR char_length(frequency_text) <= 120),
  CONSTRAINT tratamiento_item_dur_len CHECK (duration_text IS NULL OR char_length(duration_text) <= 120),
  CONSTRAINT tratamiento_item_notes_len CHECK (notes IS NULL OR char_length(notes) <= 500)
);

CREATE INDEX IF NOT EXISTS idx_avila_tratamiento_item_orden
  ON avila.tratamiento_orden_item (orden_id, created_at);
CREATE INDEX IF NOT EXISTS idx_avila_tratamiento_item_status
  ON avila.tratamiento_orden_item (status, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS uq_avila_tratamiento_item_live
  ON avila.tratamiento_orden_item (orden_id, route_code, lower(label))
  WHERE status <> 'cancelada';
