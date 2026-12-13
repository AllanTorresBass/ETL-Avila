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

export async function destroyMedicoSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(MEDICO_SESSION_COOKIE)?.value;
  if (token) {
    const db = sql();
    await db`DELETE FROM avila.medico_session WHERE token_hash = ${await hashSessionToken(token)}`;
  }
  jar.set(MEDICO_SESSION_COOKIE, "", cookieOptions(0));
}
