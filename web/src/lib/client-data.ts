import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { INVITE_HOURS } from "@/lib/client-rules";
import { hashSessionToken } from "@/lib/session-token";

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
  activatedAt: string | null;
  lastLoginAt: string | null;
  pendingInviteUntil: string | null;
};

/** What staff see for a person: whether they have a portal account and its state. */
export async function getClientAccountForPerson(personId: string): Promise<ClientAccountInfo | null> {
  if (!isUuid(personId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT ca.id::text AS id, ca.login, ca.active, ca.activated_at, ca.last_login_at,
           (SELECT max(ci.expires_at) FROM avila.client_invite ci
             WHERE ci.client_id = ca.id AND ci.used_at IS NULL AND ci.expires_at > now()) AS pending_until
    FROM avila.client_account ca
    WHERE ca.person_id = ${personId}::uuid
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    login: String(row.login),
    active: row.active === true,
    activatedAt: iso(row.activated_at),
    lastLoginAt: iso(row.last_login_at),
    pendingInviteUntil: iso(row.pending_until),
  };
}

export type CreateAccountResult = { ok: true; clientId: string } | { ok: false; error: "login_taken" | "exists" | "person" };

export async function createClientAccount(input: {
  personId: string;
  login: string;
  createdBy: string;
}): Promise<CreateAccountResult> {
  if (!isUuid(input.personId)) return { ok: false, error: "person" };
  const db = sql();
  const [person] = await db`SELECT id FROM avila.person WHERE id = ${input.personId}::uuid`;
  if (!person) return { ok: false, error: "person" };
  try {
    const [row] = await db`
      INSERT INTO avila.client_account (person_id, login, created_by)
      VALUES (${input.personId}::uuid, ${input.login}, ${input.createdBy}::uuid)
      RETURNING id::text AS id
    `;
    return { ok: true, clientId: String(row.id) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("client_account_person_id_key")) return { ok: false, error: "exists" };
    if (message.includes("client_account_login_key")) return { ok: false, error: "login_taken" };
    throw error;
  }
}

/** Replaces any unused invitation with a new one. The raw token is returned once and never stored. */
export async function issueClientInvite(clientId: string, createdBy: string): Promise<string> {
  const db = sql();
  const token = randomBytes(32).toString("base64url");
  await db`DELETE FROM avila.client_invite WHERE client_id = ${clientId}::uuid AND used_at IS NULL`;
  await db`
    INSERT INTO avila.client_invite (client_id, token_hash, expires_at, created_by)
    VALUES (
      ${clientId}::uuid,
      ${await hashSessionToken(token)},
      now() + make_interval(hours => ${INVITE_HOURS}),
      ${createdBy}::uuid
    )
  `;
  return token;
}

export async function setClientActive(clientId: string, active: boolean): Promise<void> {
  const db = sql();
  await db`UPDATE avila.client_account SET active = ${active} WHERE id = ${clientId}::uuid`;
  if (!active) await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
}

/** Clears the password and every open session, so only a fresh invitation gets the client back in. */
export async function resetClientAccess(clientId: string): Promise<void> {
  const db = sql();
  await db`UPDATE avila.client_account SET password_hash = NULL, activated_at = NULL WHERE id = ${clientId}::uuid`;
  await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
}

export type InviteInfo = { clientId: string; login: string; fullName: string | null };

export async function findOpenInvite(token: string): Promise<InviteInfo | null> {
  if (!token || token.length > 100) return null;
  const db = sql();
  const [row] = await db`
    SELECT ca.id::text AS client_id, ca.login, p.full_name
    FROM avila.client_invite ci
    JOIN avila.client_account ca ON ca.id = ci.client_id
    JOIN avila.person p ON p.id = ca.person_id
    WHERE ci.token_hash = ${await hashSessionToken(token)}
      AND ci.used_at IS NULL
      AND ci.expires_at > now()
      AND ca.active = true
  `;
  if (!row) return null;
  return {
    clientId: String(row.client_id),
    login: String(row.login),
    fullName: typeof row.full_name === "string" ? row.full_name : null,
  };
}

/**
 * The single UPDATE claims the invitation, so two requests with the same link cannot both set a password.
 * Returns the client id, or null when the link was already used, expired or revoked.
 */
export async function claimInvite(token: string, passwordHash: string): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const db = sql();
  const [claimed] = await db`
    UPDATE avila.client_invite ci
    SET used_at = now()
    FROM avila.client_account ca
    WHERE ci.token_hash = ${await hashSessionToken(token)}
      AND ci.used_at IS NULL
      AND ci.expires_at > now()
      AND ca.id = ci.client_id
      AND ca.active = true
    RETURNING ci.client_id::text AS client_id
  `;
  if (!claimed) return null;
  const clientId = String(claimed.client_id);
  await db`
    UPDATE avila.client_account
    SET password_hash = ${passwordHash}, activated_at = now()
    WHERE id = ${clientId}::uuid
  `;
  await db`DELETE FROM avila.client_session WHERE client_id = ${clientId}::uuid`;
  return clientId;
}

export type ClientLoginRow = { id: string; passwordHash: string | null; active: boolean; activated: boolean };

export async function findClientByLogin(login: string): Promise<ClientLoginRow | null> {
  const db = sql();
  const [row] = await db`
    SELECT id::text AS id, password_hash, active, activated_at
    FROM avila.client_account
    WHERE login = ${login}
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    passwordHash: typeof row.password_hash === "string" ? row.password_hash : null,
    active: row.active === true,
    activated: row.activated_at != null,
  };
}
