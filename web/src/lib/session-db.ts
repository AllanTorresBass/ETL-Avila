import { isPermission, type Permission } from "@/lib/access";

export type SessionUser = {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  roleName: string;
  permissions: Permission[];
};

/** Tagged-template client from Neon or `sql()`. */
type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => PromiseLike<Array<Record<string, unknown>>>;

function permissionList(value: unknown): Permission[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.replace(/^\{|\}$/g, "").split(",").filter(Boolean)
      : [];
  return raw.filter(isPermission);
}

export async function userFromTokenHash(db: SqlClient, tokenHash: string): Promise<SessionUser | null> {
  const rows = await db`
    SELECT
      u.id::text AS id,
      u.email,
      u.full_name,
      u.role,
      r.name_es AS role_name,
      COALESCE(array_agg(p.permission_code) FILTER (WHERE p.permission_code IS NOT NULL), '{}') AS permissions
    FROM avila.app_session s
    JOIN avila.app_user u ON u.id = s.user_id
    JOIN avila.app_role r ON r.code = u.role AND r.active = true
    LEFT JOIN avila.app_role_permission p ON p.role_code = r.code
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
      AND u.active = true
    GROUP BY u.id, u.email, u.full_name, u.role, r.name_es
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const id = row.id;
  const email = row.email;
  const role = row.role;
  const roleName = row.role_name;
  if (typeof id !== "string" || typeof email !== "string" || typeof role !== "string") return null;
  return {
    id,
    email,
    fullName: typeof row.full_name === "string" ? row.full_name : null,
    role,
    roleName: typeof roleName === "string" ? roleName : role,
    permissions: permissionList(row.permissions),
  };
}
