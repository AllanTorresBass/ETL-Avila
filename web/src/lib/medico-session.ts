import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import {
  MEDICO_SESSION_COOKIE,
  MEDICO_SESSION_MAX_AGE,
  medicoFromTokenHash,
  type MedicoUser,
} from "@/lib/medico-session-db";
import { hashSessionToken } from "@/lib/session-token";

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getCurrentMedico(): Promise<MedicoUser | null> {
  const jar = await cookies();
  const token = jar.get(MEDICO_SESSION_COOKIE)?.value;
  if (!token) return null;
  return medicoFromTokenHash(sql(), await hashSessionToken(token));
}

export async function createMedicoSession(accountId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const db = sql();
  await db`DELETE FROM avila.medico_session WHERE expires_at < now()`;
  await db`
    INSERT INTO avila.medico_session (account_id, token_hash, expires_at)
    VALUES (${accountId}::uuid, ${await hashSessionToken(token)}, now() + interval '7 days')
  `;
  await db`UPDATE avila.medico_account SET last_login_at = now() WHERE id = ${accountId}::uuid`;
  const jar = await cookies();
  jar.set(MEDICO_SESSION_COOKIE, token, cookieOptions(MEDICO_SESSION_MAX_AGE));
}

/** Opens the doctor portal as staff. Does not bump last_login_at. */
export async function createMedicoImpersonationSession(accountId: string, actorId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const db = sql();
  await db`DELETE FROM avila.medico_session WHERE expires_at < now()`;
  await db`
    INSERT INTO avila.medico_session (account_id, token_hash, expires_at, impersonated_by)
    VALUES (
      ${accountId}::uuid,
      ${await hashSessionToken(token)},
      now() + interval '7 days',
      ${actorId}::uuid
    )
  `;
  await db`
    INSERT INTO avila.medico_impersonation_event (actor_id, account_id, action)
    VALUES (${actorId}::uuid, ${accountId}::uuid, 'start')
  `;
  const jar = await cookies();
  jar.set(MEDICO_SESSION_COOKIE, token, cookieOptions(MEDICO_SESSION_MAX_AGE));
}

export async function destroyMedicoSession(): Promise<{ medicoId: string | null; wasImpersonating: boolean }> {
  const jar = await cookies();
  const token = jar.get(MEDICO_SESSION_COOKIE)?.value;
  let medicoId: string | null = null;
  let wasImpersonating = false;
  if (token) {
    const db = sql();
    const tokenHash = await hashSessionToken(token);
    const [row] = await db`
      SELECT ma.medico_id::text AS medico_id, ms.impersonated_by::text AS actor_id, ms.account_id::text AS account_id
      FROM avila.medico_session ms
      JOIN avila.medico_account ma ON ma.id = ms.account_id
      WHERE ms.token_hash = ${tokenHash}
      LIMIT 1
    `;
    if (row && typeof row.medico_id === "string") medicoId = row.medico_id;
    if (row && typeof row.actor_id === "string" && typeof row.account_id === "string") {
      wasImpersonating = true;
      await db`
        INSERT INTO avila.medico_impersonation_event (actor_id, account_id, action)
        VALUES (${row.actor_id}::uuid, ${row.account_id}::uuid, 'stop')
      `;
    }
    await db`DELETE FROM avila.medico_session WHERE token_hash = ${tokenHash}`;
  }
  jar.set(MEDICO_SESSION_COOKIE, "", cookieOptions(0));
  return { medicoId, wasImpersonating };
}
