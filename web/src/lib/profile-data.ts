import { sql } from "@/lib/db";

export type ProfileRow = {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  createdAt: string;
  updatedAt: string;
};

export type SessionRow = {
  id: string;
  createdAt: string;
  expiresAt: string;
  current: boolean;
};

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : "";
}

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const db = sql();
  const [row] = await db`
    SELECT id::text AS id, email, full_name, role, created_at, updated_at
    FROM avila.app_user
    WHERE id = ${userId}::uuid
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: typeof row.full_name === "string" ? row.full_name : null,
    role: String(row.role),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function listOwnSessions(userId: string, currentHash: string): Promise<SessionRow[]> {
  const db = sql();
  const rows = await db`
    SELECT id::text AS id, created_at, expires_at, (token_hash = ${currentHash}) AS current
    FROM avila.app_session
    WHERE user_id = ${userId}::uuid AND expires_at > now()
    ORDER BY (token_hash = ${currentHash}) DESC, created_at DESC
  `;
  return rows.map((row) => ({
    id: String(row.id),
    createdAt: iso(row.created_at),
    expiresAt: iso(row.expires_at),
    current: Boolean(row.current),
  }));
}

export async function getOwnPasswordHash(userId: string): Promise<string | null> {
  const db = sql();
  const [row] = await db`SELECT password_hash FROM avila.app_user WHERE id = ${userId}::uuid AND active = true`;
  return typeof row?.password_hash === "string" ? row.password_hash : null;
}

export async function getAvatarPathname(userId: string): Promise<string | null> {
  const db = sql();
  const [row] = await db`SELECT avatar_pathname FROM avila.app_user WHERE id = ${userId}::uuid AND active = true`;
  return typeof row?.avatar_pathname === "string" ? row.avatar_pathname : null;
}

/** Returns the previous pathname so the caller can delete the old image. */
export async function replaceAvatarPathname(userId: string, pathname: string | null): Promise<string | null> {
  const db = sql();
  const [row] = await db`
    WITH old AS (SELECT avatar_pathname FROM avila.app_user WHERE id = ${userId}::uuid),
    upd AS (
      UPDATE avila.app_user
      SET avatar_pathname = ${pathname},
          avatar_updated_at = CASE WHEN ${pathname}::text IS NULL THEN NULL ELSE now() END,
          updated_at = now()
      WHERE id = ${userId}::uuid
      RETURNING id
    )
    SELECT old.avatar_pathname FROM old, upd
  `;
  return typeof row?.avatar_pathname === "string" ? row.avatar_pathname : null;
}

export async function updateOwnName(userId: string, name: string | null): Promise<void> {
  const db = sql();
  await db`UPDATE avila.app_user SET full_name = ${name}, updated_at = now() WHERE id = ${userId}::uuid`;
}

/** Saves the new hash and signs out every other device in one step. */
export async function replaceOwnPassword(userId: string, hash: string, keepTokenHash: string): Promise<void> {
  const db = sql();
  await db.transaction([
    db`UPDATE avila.app_user SET password_hash = ${hash}, updated_at = now() WHERE id = ${userId}::uuid`,
    db`DELETE FROM avila.app_session WHERE user_id = ${userId}::uuid AND token_hash <> ${keepTokenHash}`,
  ]);
}

export async function closeOtherSessions(userId: string, keepTokenHash: string): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.app_session WHERE user_id = ${userId}::uuid AND token_hash <> ${keepTokenHash}`;
}

/** Only deletes a session that belongs to this user and is not the one in use. */
export async function closeOwnSession(userId: string, sessionId: string, keepTokenHash: string): Promise<void> {
  const db = sql();
  await db`
    DELETE FROM avila.app_session
    WHERE id = ${sessionId}::uuid AND user_id = ${userId}::uuid AND token_hash <> ${keepTokenHash}
  `;
}
