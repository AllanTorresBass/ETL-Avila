import { sql } from "@/lib/db";
import { loginAliases, portalCedulaDigits, suggestLogin } from "@/lib/client-rules";
import { hashPassword } from "@/lib/password";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

function iso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : null;
}

export type ClientAccountInfo = {
  id: string;
  login: string;
  active: boolean;
  passwordChanged: boolean;
  lastLoginAt: string | null;
};

/** What staff see for a person: whether they have a portal account and its state. */
export async function getClientAccountForPerson(personId: string): Promise<ClientAccountInfo | null> {
  if (!isUuid(personId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT id::text AS id, login, active, password_changed_at, last_login_at
    FROM avila.client_account
    WHERE person_id = ${personId}::uuid
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    login: String(row.login),
    active: row.active === true,
    passwordChanged: row.password_changed_at != null,
    lastLoginAt: iso(row.last_login_at),
  };
}

export type CreateAccountResult =
  | { ok: true; clientId: string; login: string }
  | { ok: false; error: "login_taken" | "exists" | "person" | "no_identity" };

/**
 * The login is the person's cédula, read from their record and never from the request.
 * Digits stored without a letter become `v` plus those digits. The initial password is that login.
 */
export async function createClientAccount(input: {
  personId: string;
  createdBy: string;
}): Promise<CreateAccountResult> {
  if (!isUuid(input.personId)) return { ok: false, error: "person" };
  const db = sql();
  const [person] = await db`
    SELECT identity_type::text AS identity_type, identity_number
    FROM avila.person
    WHERE id = ${input.personId}::uuid
  `;
  if (!person) return { ok: false, error: "person" };
  const login = suggestLogin(
    typeof person.identity_number === "string" ? person.identity_number : null,
    typeof person.identity_type === "string" ? person.identity_type : null,
  );
  if (!login) return { ok: false, error: "no_identity" };
  return insertClientAccount(input.personId, login, input.createdBy);
}

/**
 * Opens the portal account on the client's first successful cédula sign-in.
 * Staff did not create it, so created_by stays empty.
 */
export async function openClientAccount(personId: string): Promise<CreateAccountResult> {
  if (!isUuid(personId)) return { ok: false, error: "person" };
  const db = sql();
  const [person] = await db`
    SELECT identity_type::text AS identity_type, identity_number
    FROM avila.person
    WHERE id = ${personId}::uuid
  `;
  if (!person) return { ok: false, error: "person" };
  const login = suggestLogin(
    typeof person.identity_number === "string" ? person.identity_number : null,
    typeof person.identity_type === "string" ? person.identity_type : null,
  );
  if (!login || !portalCedulaDigits(login)) return { ok: false, error: "no_identity" };
  return insertClientAccount(personId, login, null);
}

async function insertClientAccount(
  personId: string,
  login: string,
  createdBy: string | null,
): Promise<CreateAccountResult> {
  const db = sql();
  try {
    const [row] = await db`
      INSERT INTO avila.client_account (person_id, login, password_hash, activated_at, created_by)
      VALUES (${personId}::uuid, ${login}, ${await hashPassword(login)}, now(), ${createdBy}::uuid)
      RETURNING id::text AS id
    `;
    return { ok: true, clientId: String(row.id), login };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("client_account_person_id_key")) return { ok: false, error: "exists" };
    if (message.includes("client_account_login_key")) return { ok: false, error: "login_taken" };
    throw error;
  }
}

/** The one person whose stored cédula is this login, or null when none or more than one match. */
export async function findCedulaPersonForLogin(login: string): Promise<{ id: string } | null> {
  const digits = portalCedulaDigits(login);
  if (!digits) return null;
  const db = sql();
  const rows = await db`
    SELECT id::text AS id
    FROM avila.person
    WHERE identity_type = 'cedula'
      AND regexp_replace(coalesce(identity_number, ''), '[^0-9]', '', 'g') = ${digits}
      AND regexp_replace(coalesce(identity_number, ''), '[^0-9]', '', 'g') !~ '^20[2-3][0-9]{5}$'
    LIMIT 2
  `;
  if (rows.length !== 1) return null;
  const id = rows[0]?.id;
  if (typeof id !== "string" || !isUuid(id)) return null;
  return { id };
}

export async function setClientActive(clientId: string, active: boolean): Promise<void> {
  const db = sql();
  await db`UPDATE avila.client_account SET active = ${active} WHERE id = ${clientId}::uuid`;
  if (!active) await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
}

/** Puts the initial password (the document number) back and closes every open session. */
export async function resetClientPassword(clientId: string): Promise<void> {
  const db = sql();
  const [row] = await db`SELECT login FROM avila.client_account WHERE id = ${clientId}::uuid`;
  if (!row) return;
  await db`
    UPDATE avila.client_account
    SET password_hash = ${await hashPassword(String(row.login))},
        password_changed_at = NULL,
        activated_at = coalesce(activated_at, now())
    WHERE id = ${clientId}::uuid
  `;
  await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
}

/** Stores the client's own password and closes every session, so the caller must open a fresh one. */
export async function setClientPassword(clientId: string, passwordHash: string): Promise<void> {
  const db = sql();
  await db`
    UPDATE avila.client_account
    SET password_hash = ${passwordHash}, password_changed_at = now()
    WHERE id = ${clientId}::uuid
  `;
  await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
}

export type ClientCredentials = { passwordHash: string | null; passwordChanged: boolean };

export async function getClientCredentials(clientId: string): Promise<ClientCredentials | null> {
  if (!isUuid(clientId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT password_hash, password_changed_at FROM avila.client_account WHERE id = ${clientId}::uuid
  `;
  if (!row) return null;
  return {
    passwordHash: typeof row.password_hash === "string" ? row.password_hash : null,
    passwordChanged: row.password_changed_at != null,
  };
}

export type ClientLoginRow = {
  id: string;
  passwordHash: string | null;
  active: boolean;
  activated: boolean;
  passwordChanged: boolean;
};

export async function findClientByLogin(login: string): Promise<ClientLoginRow | null> {
  const aliases = loginAliases(login);
  if (aliases.length === 0) return null;
  const db = sql();
  const [row] = await db`
    SELECT id::text AS id, password_hash, active, activated_at, password_changed_at
    FROM avila.client_account
    WHERE login = ANY(${aliases})
    ORDER BY CASE WHEN login = ${login} THEN 0 ELSE 1 END
    LIMIT 1
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    passwordHash: typeof row.password_hash === "string" ? row.password_hash : null,
    active: row.active === true,
    activated: row.activated_at != null,
    passwordChanged: row.password_changed_at != null,
  };
}
