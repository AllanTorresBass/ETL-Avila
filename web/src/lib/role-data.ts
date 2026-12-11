import {
  isPermission,
  lockedRolePermissions,
  roleCodeFromName,
  type Permission,
} from "@/lib/access";
import { sql } from "@/lib/db";

export type RoleRow = {
  code: string;
  name_es: string;
  description: string | null;
  system: boolean;
  active: boolean;
  user_count: number;
};

export type PermissionRow = {
  code: Permission;
  area: string;
  name_es: string;
  sort_order: number;
};

export type RoleError = "rol" | "sistema" | "en_uso" | "permiso" | "datos";

function asPermissionRows(rows: Record<string, unknown>[]): PermissionRow[] {
  return rows.flatMap((row) => {
    if (!isPermission(row.code) || typeof row.area !== "string" || typeof row.name_es !== "string") return [];
    return [
      {
        code: row.code,
        area: row.area,
        name_es: row.name_es,
        sort_order: typeof row.sort_order === "number" ? row.sort_order : Number(row.sort_order) || 0,
      },
    ];
  });
}

export async function listRoles(): Promise<RoleRow[]> {
  const db = sql();
  const rows = await db`
    SELECT
      r.code,
      r.name_es,
      r.description,
      r.system,
      r.active,
      count(u.id)::int AS user_count
    FROM avila.app_role r
    LEFT JOIN avila.app_user u ON u.role = r.code
    GROUP BY r.code, r.name_es, r.description, r.system, r.active
    ORDER BY CASE r.code WHEN 'super_admin' THEN 0 WHEN 'revisor' THEN 1 WHEN 'lector' THEN 2 ELSE 3 END,
      r.name_es
  `;
  return rows.map((row) => ({
    code: String(row.code),
    name_es: String(row.name_es),
    description: typeof row.description === "string" ? row.description : null,
    system: Boolean(row.system),
    active: Boolean(row.active),
    user_count: Number(row.user_count) || 0,
  }));
}

export async function listActiveRoles(): Promise<RoleRow[]> {
  const roles = await listRoles();
  return roles.filter((role) => role.active);
}

export async function listPermissionCatalog(): Promise<PermissionRow[]> {
  const db = sql();
  const rows = await db`
    SELECT code, area, name_es, sort_order
    FROM avila.app_permission
    ORDER BY sort_order, code
  `;
  return asPermissionRows(rows);
}

export async function listRoleGrants(): Promise<Record<string, Permission[]>> {
  const db = sql();
  const rows = await db`
    SELECT role_code, permission_code
    FROM avila.app_role_permission
  `;
  const grants: Record<string, Permission[]> = {};
  for (const row of rows) {
    if (typeof row.role_code !== "string" || !isPermission(row.permission_code)) continue;
    const list = grants[row.role_code] ?? [];
    list.push(row.permission_code);
    grants[row.role_code] = list;
  }
  return grants;
}

export async function permissionsForRole(roleCode: string): Promise<Permission[]> {
  const db = sql();
  const rows = await db`
    SELECT permission_code
    FROM avila.app_role_permission
    WHERE role_code = ${roleCode}
  `;
  return rows.map((row) => row.permission_code).filter(isPermission);
}

export async function roleIsActive(roleCode: string): Promise<boolean> {
  const db = sql();
  const [row] = await db`
    SELECT active FROM avila.app_role WHERE code = ${roleCode} LIMIT 1
  `;
  return Boolean(row?.active);
}

function keptPermissions(roleCode: string, requested: readonly string[]): Permission[] | RoleError {
  if (requested.some((code) => code.trim() !== "" && !isPermission(code))) return "permiso";
  const next = requested.filter(isPermission);
  const locked = lockedRolePermissions(roleCode);
  if (locked.some((code) => !next.includes(code))) return "permiso";
  return next;
}

export async function createRole(input: {
  name: string;
  copyFromLector: boolean;
}): Promise<RoleError | null> {
  const name = input.name.trim().slice(0, 80);
  const code = roleCodeFromName(name);
  if (!name || !code) return "rol";
  const db = sql();
  const [existing] = await db`SELECT code FROM avila.app_role WHERE code = ${code} LIMIT 1`;
  if (existing) return "rol";
  await db`
    INSERT INTO avila.app_role (code, name_es, description, system)
    VALUES (${code}, ${name}, ${input.copyFromLector ? "Copia de Lector" : "Rol sin permisos"}, false)
  `;
  if (input.copyFromLector) {
    await db`
      INSERT INTO avila.app_role_permission (role_code, permission_code)
      SELECT ${code}, permission_code
      FROM avila.app_role_permission
      WHERE role_code = 'lector'
    `;
  }
  return null;
}

export async function replaceRolePermissions(
  actorRole: string,
  roleCode: string,
  requested: readonly string[],
): Promise<RoleError | null> {
  if (!/^[a-z][a-z0-9_]{0,39}$/.test(roleCode)) return "datos";
  const next = keptPermissions(roleCode, requested);
  if (typeof next === "string") return next;
  if (actorRole === roleCode && !next.includes("roles.manage")) return "permiso";
  const db = sql();
  const [role] = await db`SELECT code FROM avila.app_role WHERE code = ${roleCode} LIMIT 1`;
  if (!role) return "datos";
  if (next.length === 0) {
    await db`DELETE FROM avila.app_role_permission WHERE role_code = ${roleCode}`;
    return null;
  }
  await db`
    WITH removed AS (
      DELETE FROM avila.app_role_permission
      WHERE role_code = ${roleCode}
      RETURNING role_code
    )
    INSERT INTO avila.app_role_permission (role_code, permission_code)
    SELECT ${roleCode}, perm
    FROM unnest(${next}::text[]) AS perm
  `;
  return null;
}

export async function setRoleActive(roleCode: string, active: boolean): Promise<RoleError | null> {
  const db = sql();
  const [role] = await db`
    SELECT system FROM avila.app_role WHERE code = ${roleCode} LIMIT 1
  `;
  if (!role) return "datos";
  if (role.system && !active) return "sistema";
  await db`
    UPDATE avila.app_role
    SET active = ${active}, updated_at = now()
    WHERE code = ${roleCode}
  `;
  if (!active) {
    await db`
      DELETE FROM avila.app_session
      WHERE user_id IN (SELECT id FROM avila.app_user WHERE role = ${roleCode})
    `;
  }
  return null;
}

export async function deleteRole(roleCode: string): Promise<RoleError | null> {
  const db = sql();
  const [role] = await db`
    SELECT r.system, count(u.id)::int AS user_count
    FROM avila.app_role r
    LEFT JOIN avila.app_user u ON u.role = r.code
    WHERE r.code = ${roleCode}
    GROUP BY r.system
  `;
  if (!role) return "datos";
  if (role.system) return "sistema";
  if (Number(role.user_count) > 0) return "en_uso";
  await db`DELETE FROM avila.app_role WHERE code = ${roleCode}`;
  return null;
}
