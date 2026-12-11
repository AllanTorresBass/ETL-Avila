-- Staff roles and the permission matrix.
-- Apply with DATABASE_URL_UNPOOLED after 017_estudio_catalogo.sql.
--
-- Permissions are a fixed catalog. Roles and the cells are data.
-- super_admin, revisor, and lector stay system roles and keep the access
-- they had when the catalog was only read / review / manage_users.

CREATE TABLE IF NOT EXISTS avila.app_role (
  code text PRIMARY KEY,
  name_es text NOT NULL,
  description text,
  system boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_role_code_check CHECK (code ~ '^[a-z][a-z0-9_]{0,39}$')
);

CREATE TABLE IF NOT EXISTS avila.app_permission (
  code text PRIMARY KEY,
  area text NOT NULL,
  name_es text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS avila.app_role_permission (
  role_code text NOT NULL REFERENCES avila.app_role (code) ON DELETE CASCADE,
  permission_code text NOT NULL REFERENCES avila.app_permission (code) ON DELETE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);

INSERT INTO avila.app_role (code, name_es, description, system) VALUES
  ('super_admin', 'Super admin', 'Lectura, revisión, citas y cuentas', true),
  ('revisor', 'Revisor', 'Lectura, revisión y citas', true),
  ('lector', 'Lector', 'Solo lectura', true)
ON CONFLICT (code) DO UPDATE
  SET name_es = EXCLUDED.name_es,
      description = EXCLUDED.description,
      system = true,
      updated_at = now();

INSERT INTO avila.app_permission (code, area, name_es, sort_order) VALUES
  ('personas.read', 'Personas', 'Ver personas', 10),
  ('facturas.read', 'Facturas', 'Ver facturas', 20),
  ('autorizaciones.read', 'Autorizaciones', 'Ver autorizaciones', 30),
  ('documentos.read', 'Documentos', 'Ver documentos', 40),
  ('medicos.read', 'Médicos', 'Ver médicos', 50),
  ('estudios.read', 'Estudios', 'Ver estudios', 60),
  ('especialidades.read', 'Especialidades', 'Ver especialidades', 70),
  ('paneles.read', 'Paneles', 'Ver paneles', 80),
  ('revision.review', 'Revisión', 'Revisar casos', 90),
  ('citas.read', 'Citas', 'Ver citas', 100),
  ('citas.manage', 'Citas', 'Gestionar citas', 110),
  ('users.manage', 'Acceso', 'Gestionar cuentas', 120),
  ('roles.manage', 'Acceso', 'Gestionar roles', 130)
ON CONFLICT (code) DO UPDATE
  SET area = EXCLUDED.area,
      name_es = EXCLUDED.name_es,
      sort_order = EXCLUDED.sort_order;

INSERT INTO avila.app_role_permission (role_code, permission_code)
SELECT role_code, permission_code
FROM (
  VALUES
    ('super_admin', 'personas.read'),
    ('super_admin', 'facturas.read'),
    ('super_admin', 'autorizaciones.read'),
    ('super_admin', 'documentos.read'),
    ('super_admin', 'medicos.read'),
    ('super_admin', 'estudios.read'),
    ('super_admin', 'especialidades.read'),
    ('super_admin', 'paneles.read'),
    ('super_admin', 'revision.review'),
    ('super_admin', 'citas.read'),
    ('super_admin', 'citas.manage'),
    ('super_admin', 'users.manage'),
    ('super_admin', 'roles.manage'),
    ('revisor', 'personas.read'),
    ('revisor', 'facturas.read'),
    ('revisor', 'autorizaciones.read'),
    ('revisor', 'documentos.read'),
    ('revisor', 'medicos.read'),
    ('revisor', 'estudios.read'),
    ('revisor', 'especialidades.read'),
    ('revisor', 'paneles.read'),
    ('revisor', 'revision.review'),
    ('revisor', 'citas.read'),
    ('revisor', 'citas.manage'),
    ('lector', 'personas.read'),
    ('lector', 'facturas.read'),
    ('lector', 'autorizaciones.read'),
    ('lector', 'documentos.read'),
    ('lector', 'medicos.read'),
    ('lector', 'estudios.read'),
    ('lector', 'especialidades.read'),
    ('lector', 'paneles.read'),
    ('lector', 'citas.read')
) AS seed (role_code, permission_code)
ON CONFLICT DO NOTHING;

ALTER TABLE avila.app_user DROP CONSTRAINT IF EXISTS app_user_role_check;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'app_user_role_fk' AND conrelid = 'avila.app_user'::regclass
  ) THEN
    ALTER TABLE avila.app_user
      ADD CONSTRAINT app_user_role_fk
      FOREIGN KEY (role) REFERENCES avila.app_role (code);
  END IF;
END $$;
