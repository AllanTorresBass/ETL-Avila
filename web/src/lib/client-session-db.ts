export const CLIENT_SESSION_COOKIE = "avila_client";

export const CLIENT_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type ClientUser = {
  clientId: string;
  personId: string;
  login: string;
  fullName: string | null;
};

/** Tagged-template client from Neon or `sql()`. */
type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => PromiseLike<Array<Record<string, unknown>>>;

/** Safe to call from the proxy: it imports nothing from `next/headers`. */
export async function clientFromTokenHash(db: SqlClient, tokenHash: string): Promise<ClientUser | null> {
  const rows = await db`
    SELECT ca.id::text AS client_id, ca.person_id::text AS person_id, ca.login, p.full_name
    FROM avila.client_session cs
    JOIN avila.client_account ca ON ca.id = cs.client_id
    JOIN avila.person p ON p.id = ca.person_id
    WHERE cs.token_hash = ${tokenHash}
      AND cs.expires_at > now()
      AND ca.active = true
      AND ca.activated_at IS NOT NULL
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const { client_id: clientId, person_id: personId, login } = row;
  if (typeof clientId !== "string" || typeof personId !== "string" || typeof login !== "string") return null;
  return {
    clientId,
    personId,
    login,
    fullName: typeof row.full_name === "string" ? row.full_name : null,
  };
}
