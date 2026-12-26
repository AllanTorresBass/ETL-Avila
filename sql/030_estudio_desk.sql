-- Study department desk: per-account family grants and staff-uploaded results.
-- Apply with DATABASE_URL_UNPOOLED after 029_public_content.sql.
--
-- A grant is one bookable estudio_tipo on one staff account. Super admin does
-- not need rows: the reader treats that role as every family.
-- Staff result files stay off avila.estudio and avila.document, so an ETL
-- rebuild cannot delete them and a backup source_file is not required.

CREATE TABLE IF NOT EXISTS avila.app_user_estudio_tipo (
  user_id uuid NOT NULL REFERENCES avila.app_user (id) ON DELETE CASCADE,
  estudio_tipo_code text NOT NULL REFERENCES avila.estudio_tipo (code) ON DELETE RESTRICT,
  can_manage boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, estudio_tipo_code)
);

CREATE INDEX IF NOT EXISTS idx_avila_app_user_estudio_tipo_code
  ON avila.app_user_estudio_tipo (estudio_tipo_code);

CREATE TABLE IF NOT EXISTS avila.estudio_resultado (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cita_id uuid NOT NULL UNIQUE REFERENCES avila.cita (id) ON DELETE RESTRICT,
  person_id uuid NOT NULL REFERENCES avila.person (id) ON DELETE RESTRICT,
  estudio_tipo_code text NOT NULL REFERENCES avila.estudio_tipo (code) ON DELETE RESTRICT,
  created_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_estudio_resultado_person
  ON avila.estudio_resultado (person_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avila_estudio_resultado_tipo
  ON avila.estudio_resultado (estudio_tipo_code, created_at DESC);

CREATE TABLE IF NOT EXISTS avila.estudio_resultado_archivo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resultado_id uuid NOT NULL REFERENCES avila.estudio_resultado (id) ON DELETE CASCADE,
  blob_pathname text NOT NULL UNIQUE,
  content_type text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size > 0),
  original_name text,
  uploaded_by uuid REFERENCES avila.app_user (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avila_estudio_resultado_archivo_resultado
  ON avila.estudio_resultado_archivo (resultado_id, created_at);
