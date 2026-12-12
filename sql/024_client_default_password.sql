-- Clients now sign in with their document number and start with it as the password.
-- NULL means the password is still the initial one; the portal then invites the client to change it.
ALTER TABLE avila.client_account
  ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;
