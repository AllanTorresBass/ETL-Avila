import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import {
  CLIENT_SESSION_COOKIE,
  CLIENT_SESSION_MAX_AGE,
  clientFromTokenHash,
  type ClientUser,
} from "@/lib/client-session-db";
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

export async function getCurrentClient(): Promise<ClientUser | null> {
  const jar = await cookies();
  const token = jar.get(CLIENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  return clientFromTokenHash(sql(), await hashSessionToken(token));
}

export async function createClientSession(clientId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const db = sql();
  await db`DELETE FROM avila.client_session WHERE expires_at < now()`;
  await db`
    INSERT INTO avila.client_session (client_id, token_hash, expires_at)
    VALUES (${clientId}::uuid, ${await hashSessionToken(token)}, now() + interval '7 days')
  `;
  await db`UPDATE avila.client_account SET last_login_at = now() WHERE id = ${clientId}::uuid`;
  const jar = await cookies();
  jar.set(CLIENT_SESSION_COOKIE, token, cookieOptions(CLIENT_SESSION_MAX_AGE));
}

export async function destroyClientSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CLIENT_SESSION_COOKIE)?.value;
  if (token) {
    const db = sql();
    await db`DELETE FROM avila.client_session WHERE token_hash = ${await hashSessionToken(token)}`;
  }
  jar.set(CLIENT_SESSION_COOKIE, "", cookieOptions(0));
}
