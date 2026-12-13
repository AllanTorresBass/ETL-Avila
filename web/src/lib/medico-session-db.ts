export const MEDICO_SESSION_COOKIE = "avila_medico";

export const MEDICO_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type MedicoUser = {
  accountId: string;
  medicoId: string;
  login: string;
  fullName: string;
  title: string | null;
};

/** Tagged-template client from Neon or `sql()`. */
type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => PromiseLike<Array<Record<string, unknown>>>;

/** Safe to call from the proxy: it imports nothing from `next/headers`. */
export async function medicoFromTokenHash(db: SqlClient, tokenHash: string): Promise<MedicoUser | null> {
  const rows = await db`
    SELECT ma.id::text AS account_id, ma.medico_id::text AS medico_id, ma.login,
           m.full_name, m.title
    FROM avila.medico_session ms
    JOIN avila.medico_account ma ON ma.id = ms.account_id
    JOIN avila.medico m ON m.id = ma.medico_id
    WHERE ms.token_hash = ${tokenHash}
      AND ms.expires_at > now()
      AND ma.active = true
      AND m.merged_into IS NULL
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const { account_id: accountId, medico_id: medicoId, login, full_name: fullName } = row;
  if (
    typeof accountId !== "string" ||
    typeof medicoId !== "string" ||
    typeof login !== "string" ||
    typeof fullName !== "string"
  ) {
    return null;
  }
  return {
    accountId,
    medicoId,
    login,
    fullName,
    title: typeof row.title === "string" ? row.title : null,
  };
}
