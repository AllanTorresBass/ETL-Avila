-- Contact read from the clinic roster. License numbers stay on the existing columns.
-- Apply with DATABASE_URL_UNPOOLED after 024_client_default_password.sql.

ALTER TABLE avila.medico
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS consultorio_address text,
  ADD COLUMN IF NOT EXISTS schedule_text text,
  ADD COLUMN IF NOT EXISTS cedula text;
