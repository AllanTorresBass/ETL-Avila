import { isPermission, type Permission } from "@/lib/access";
import type { EstudioTipoGrant } from "@/lib/estudio-desk-access";

export type SessionActor = {
  id: string;
  email: string;
  fullName: string | null;
};

export type SessionUser = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: string;
  roleName: string;
  permissions: Permission[];
  /** Department grants for the study desk. Super admin is treated as every family in the helpers. */
  estudioTipos: EstudioTipoGrant[];
  /** The signed-in admin, set only while this session is viewing another staff account. */
  actor: SessionActor | null;
};

/** The version in the query string changes with each upload, so browsers can cache the image. */
export function avatarUrlFor(userId: string, pathname: unknown, updatedAt: unknown): string | null {
  if (typeof pathname !== "string" || !pathname) return null;
  const stamp = updatedAt instanceof Date ? updatedAt.getTime() : Date.parse(String(updatedAt ?? ""));
  return `/api/avatar/${userId}?v=${Number.isFinite(stamp) ? stamp : 0}`;
}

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

function text(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function grantList(value: unknown): EstudioTipoGrant[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? parseJsonArray(value)
      : [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { code?: unknown; canManage?: unknown; can_manage?: unknown };
    if (typeof row.code !== "string" || !row.code) return [];
    return [{ code: row.code, canManage: row.canManage === true || row.can_manage === true }];
  });
}

function parseJsonArray(value: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function accountFrom(
  row: Record<string, unknown>,
  prefix: "principal" | "subject",
): SessionUser | null {
  const id = text(row[`${prefix}_id`]);
  const email = text(row[`${prefix}_email`]);
  const role = text(row[`${prefix}_role`]);
  if (!id || !email || !role) return null;
  const roleName = text(row[`${prefix}_role_name`]);
  return {
    id,
    email,
    fullName: text(row[`${prefix}_name`]),
    avatarUrl: avatarUrlFor(id, row[`${prefix}_avatar_pathname`], row[`${prefix}_avatar_updated_at`]),
    role,
    roleName: roleName || role,
    permissions: permissionList(row[`${prefix}_permissions`]),
    estudioTipos: grantList(row[`${prefix}_estudio_tipos`]),
    actor: null,
  };
}

export async function userFromTokenHash(db: SqlClient, tokenHash: string): Promise<SessionUser | null> {
  const rows = await db`
    SELECT
      s.act_as_user_id::text AS act_as_id,
      p.id::text AS principal_id,
      p.email AS principal_email,
      p.full_name AS principal_name,
      p.avatar_pathname AS principal_avatar_pathname,
      p.avatar_updated_at AS principal_avatar_updated_at,
      p.role AS principal_role,
      pr.name_es AS principal_role_name,
      COALESCE((
        SELECT array_agg(pp.permission_code)
        FROM avila.app_role_permission pp
        WHERE pp.role_code = p.role
      ), '{}') AS principal_permissions,
      COALESCE((
        SELECT json_agg(json_build_object('code', g.estudio_tipo_code, 'canManage', g.can_manage) ORDER BY g.estudio_tipo_code)
        FROM avila.app_user_estudio_tipo g
        WHERE g.user_id = p.id
      ), '[]'::json) AS principal_estudio_tipos,
      su.id::text AS subject_id,
      su.active AS subject_active,
      su.email AS subject_email,
      su.full_name AS subject_name,
      su.avatar_pathname AS subject_avatar_pathname,
      su.avatar_updated_at AS subject_avatar_updated_at,
      su.role AS subject_role,
      sr.name_es AS subject_role_name,
      sr.active AS subject_role_active,
      COALESCE((
        SELECT array_agg(sp.permission_code)
        FROM avila.app_role_permission sp
        WHERE sp.role_code = su.role
      ), '{}') AS subject_permissions,
      COALESCE((
        SELECT json_agg(json_build_object('code', g.estudio_tipo_code, 'canManage', g.can_manage) ORDER BY g.estudio_tipo_code)
        FROM avila.app_user_estudio_tipo g
        WHERE g.user_id = su.id
      ), '[]'::json) AS subject_estudio_tipos
    FROM avila.app_session s
    JOIN avila.app_user p ON p.id = s.user_id
    JOIN avila.app_role pr ON pr.code = p.role
    LEFT JOIN avila.app_user su ON su.id = s.act_as_user_id
    LEFT JOIN avila.app_role sr ON sr.code = su.role
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
      AND p.active = true
      AND pr.active = true
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const principal = accountFrom(row, "principal");
  if (!principal) return null;

  const actAs = text(row.act_as_id);
  const subject = actAs ? accountFrom(row, "subject") : null;
  const subjectUsable = Boolean(subject) && Boolean(row.subject_active) && Boolean(row.subject_role_active);
  if (actAs && !subjectUsable) {
    await db`
      WITH switched AS (
        UPDATE avila.app_session AS s
        SET act_as_user_id = NULL
        FROM (
          SELECT user_id, act_as_user_id
          FROM avila.app_session
          WHERE token_hash = ${tokenHash}
            AND act_as_user_id IS NOT NULL
        ) AS prev
        WHERE s.token_hash = ${tokenHash}
          AND s.act_as_user_id = prev.act_as_user_id
        RETURNING s.user_id AS actor_id, prev.act_as_user_id AS subject_id
      )
      INSERT INTO avila.app_impersonation_event (actor_id, subject_id, action)
      SELECT actor_id, subject_id, 'stop'
      FROM switched
    `;
  }
  if (!subject || !subjectUsable) return principal;
  return {
    ...subject,
    actor: { id: principal.id, email: principal.email, fullName: principal.fullName },
  };
}
