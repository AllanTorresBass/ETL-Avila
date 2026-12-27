import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { isUuid } from "@/lib/client-data";
import { QR_LOGIN_TTL_MINUTES, greetingName, isQrToken } from "@/lib/client-qr-rules";
import { hashSessionToken } from "@/lib/session-token";

/**
 * Creates a single-use sign-in token for a client and returns the raw token once.
 * Only its SHA-256 is stored, and any earlier unused token for the same client is dropped,
 * so the newest QR on screen is the only one that works.
 */
export async function issueQrLoginToken(clientId: string, createdBy: string): Promise<string> {
  if (!isUuid(clientId)) throw new Error("Invalid client id");
  const db = sql();
  const token = randomBytes(32).toString("base64url");
  await db`DELETE FROM avila.client_invite WHERE expires_at < now() - interval '1 day'`;
  await db`DELETE FROM avila.client_invite WHERE client_id = ${clientId}::uuid AND used_at IS NULL`;
  await db`
    INSERT INTO avila.client_invite (client_id, token_hash, expires_at, created_by)
    VALUES (
      ${clientId}::uuid,
      ${await hashSessionToken(token)},
      now() + make_interval(mins => ${QR_LOGIN_TTL_MINUTES}),
      ${createdBy}::uuid
    )
  `;
  return token;
}

/** Whether the token can still be redeemed, and who it opens. Never consumes it. */
export async function peekQrLoginToken(token: string): Promise<{ firstName: string } | null> {
  if (!isQrToken(token)) return null;
  const db = sql();
  const [row] = await db`
    SELECT p.full_name
    FROM avila.client_invite i
    JOIN avila.client_account a ON a.id = i.client_id
    JOIN avila.person p ON p.id = a.person_id
    WHERE i.token_hash = ${await hashSessionToken(token)}
      AND i.used_at IS NULL
      AND i.expires_at > now()
      AND a.active
      AND a.activated_at IS NOT NULL
  `;
  if (!row) return null;
  return { firstName: greetingName(typeof row.full_name === "string" ? row.full_name : null) };
}

/**
 * Consumes the token in one atomic statement, so two scans of the same QR cannot both sign in.
 * Returns the client id, or null when the token is unknown, used, expired, or the account is off.
 */
export async function redeemQrLoginToken(token: string): Promise<string | null> {
  if (!isQrToken(token)) return null;
  const db = sql();
  const [row] = await db`
    UPDATE avila.client_invite i
    SET used_at = now()
    FROM avila.client_account a
    WHERE i.token_hash = ${await hashSessionToken(token)}
      AND i.used_at IS NULL
      AND i.expires_at > now()
      AND a.id = i.client_id
      AND a.active
      AND a.activated_at IS NOT NULL
    RETURNING i.client_id::text AS client_id
  `;
  return row && typeof row.client_id === "string" ? row.client_id : null;
}
