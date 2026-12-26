import type { Permission } from "@/lib/access";
import { isPermission } from "@/lib/access";
import { sql } from "@/lib/db";
import type { EstudioTipoGrant } from "@/lib/estudio-desk-access";
import { listBookableEstudioTipos } from "@/lib/estudio-desk-data";
import { clearImpersonationsOf } from "@/lib/impersonation-data";
import { hashPassword } from "@/lib/password";
import { permissionsForRole, roleIsActive } from "@/lib/role-data";

export type StaffUserRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  active: boolean;
  estudioTipos: EstudioTipoGrant[];
};

export async function listStaffUsers(): Promise<StaffUserRow[]> {
  const db = sql();
  const rows = await db`
    SELECT id::text AS id, email, full_name, role, active
    FROM avila.app_user
    ORDER BY CASE role WHEN 'super_admin' THEN 0 WHEN 'revisor' THEN 1 ELSE 2 END, email
  `;
  const grants = await db`
    SELECT user_id::text AS user_id, estudio_tipo_code, can_manage
    FROM avila.app_user_estudio_tipo
  `;
  const byUser = new Map<string, EstudioTipoGrant[]>();
  for (const row of grants) {
    if (typeof row.user_id !== "string" || typeof row.estudio_tipo_code !== "string") continue;
    const list = byUser.get(row.user_id) ?? [];
    list.push({ code: row.estudio_tipo_code, canManage: row.can_manage === true });
    byUser.set(row.user_id, list);
  }
  return rows.flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.email !== "string" || typeof row.role !== "string") return [];
    return [
      {
        id: row.id,
        email: row.email,
        full_name: typeof row.full_name === "string" ? row.full_name : null,
        role: row.role,
        active: Boolean(row.active),
        estudioTipos: byUser.get(row.id) ?? [],
      },
    ];
  });
}

export async function deleteExpiredSessions(): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.app_session WHERE expires_at < now()`;
}

export async function findStaffByEmail(email: string): Promise<{
  id: string;
  password_hash: string;
  role: string;
  active: boolean;
  permissions: Permission[];
} | null> {
  const db = sql();
  const rows = await db`
    SELECT
      u.id::text AS id,
      u.password_hash,
      u.role,
      u.active,
      COALESCE(array_agg(p.permission_code) FILTER (WHERE p.permission_code IS NOT NULL), '{}') AS permissions
    FROM avila.app_user u
    JOIN avila.app_role r ON r.code = u.role AND r.active = true
    LEFT JOIN avila.app_role_permission p ON p.role_code = r.code
    WHERE u.email = ${email}
    GROUP BY u.id, u.password_hash, u.role, u.active
    LIMIT 1
  `;
  const user = rows[0];
  if (!user || typeof user.id !== "string" || typeof user.password_hash !== "string" || typeof user.role !== "string") {
    return null;
  }
  const raw = user.permissions;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.replace(/^\{|\}$/g, "").split(",").filter(Boolean)
      : [];
  return {
    id: user.id,
    password_hash: user.password_hash,
    role: user.role,
    active: Boolean(user.active),
    permissions: list.filter(isPermission),
  };
}

export async function staffEmailTaken(email: string): Promise<boolean> {
  const db = sql();
  const [existing] = await db`SELECT id FROM avila.app_user WHERE email = ${email} LIMIT 1`;
  return Boolean(existing);
}

export async function insertStaffUser(input: {
  email: string;
  passwordHash: string;
  fullName: string | null;
  role: string;
}): Promise<string | null> {
  const db = sql();
  const [row] = await db`
    INSERT INTO avila.app_user (email, password_hash, full_name, role)
    VALUES (${input.email}, ${input.passwordHash}, ${input.fullName}, ${input.role})
    RETURNING id::text AS id
  `;
  return typeof row?.id === "string" ? row.id : null;
}

export function parseEstudioTipoGrants(readCodes: string[], manageCodes: string[]): EstudioTipoGrant[] {
  const manage = new Set(manageCodes);
  const codes = new Set([...readCodes, ...manageCodes]);
  return [...codes]
    .filter((code) => /^[a-z][a-z0-9_]{0,63}$/.test(code))
    .map((code) => ({ code, canManage: manage.has(code) }));
}

export async function replaceUserEstudioTipos(userId: string, grants: EstudioTipoGrant[]): Promise<void> {
  if (!UUID.test(userId)) return;
  const allowed = new Set((await listBookableEstudioTipos()).map((tipo) => tipo.code));
  const clean = grants.filter((grant) => allowed.has(grant.code));
  const db = sql();
  await db`DELETE FROM avila.app_user_estudio_tipo WHERE user_id = ${userId}::uuid`;
  for (const grant of clean) {
    await db`
      INSERT INTO avila.app_user_estudio_tipo (user_id, estudio_tipo_code, can_manage)
      VALUES (${userId}::uuid, ${grant.code}, ${grant.canManage})
    `;
  }
}

export async function getStaffRole(id: string): Promise<{ id: string; role: string } | null> {
  const db = sql();
  const [target] = await db`
    SELECT id::text AS id, role FROM avila.app_user WHERE id = ${id}::uuid LIMIT 1
  `;
  return (target as { id: string; role: string } | undefined) ?? null;
}

export async function countOtherActiveSuperAdmins(id: string): Promise<number> {
  const db = sql();
  const [count] = await db`
    SELECT count(*)::int AS n
    FROM avila.app_user
    WHERE role = 'super_admin' AND active = true AND id <> ${id}::uuid
  `;
  return count?.n ?? 0;
}

export async function updateStaffUser(input: {
  id: string;
  role: string;
  active: boolean;
  fullName: string | null;
  passwordHash?: string;
}): Promise<void> {
  const db = sql();
  if (input.passwordHash) {
    await db`
      UPDATE avila.app_user
      SET role = ${input.role},
          active = ${input.active},
          full_name = ${input.fullName},
          password_hash = ${input.passwordHash},
          updated_at = now()
      WHERE id = ${input.id}::uuid
    `;
    return;
  }
  await db`
    UPDATE avila.app_user
    SET role = ${input.role},
        active = ${input.active},
        full_name = ${input.fullName},
        updated_at = now()
    WHERE id = ${input.id}::uuid
  `;
}

export async function deleteStaffSessions(userId: string): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.app_session WHERE user_id = ${userId}::uuid`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f-]{36}$/i;

export type StaffAccountError = "datos" | "password" | "duplicate" | "self" | "last" | "permiso";

export async function createStaffAccount(input: {
  email: string;
  password: string;
  role: string;
  fullName: string;
  estudioTipos?: EstudioTipoGrant[];
}): Promise<StaffAccountError | null> {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim().slice(0, 120);
  if (!EMAIL.test(email) || !(await roleIsActive(input.role))) return "datos";
  if (input.password.length < 8 || input.password.length > 200) return "password";
  if (await staffEmailTaken(email)) return "duplicate";
  const id = await insertStaffUser({
    email,
    passwordHash: await hashPassword(input.password),
    fullName: fullName || null,
    role: input.role,
  });
  if (!id) return "datos";
  await replaceUserEstudioTipos(id, input.estudioTipos ?? []);
  return null;
}

export async function updateStaffAccount(
  actorId: string,
  input: {
    id: string;
    role: string;
    active: boolean;
    password: string;
    fullName: string;
    estudioTipos?: EstudioTipoGrant[];
  },
): Promise<{ error: StaffAccountError } | { error: null; rotateSession: boolean }> {
  const fullName = input.fullName.trim().slice(0, 120);
  if (!UUID.test(input.id) || !(await roleIsActive(input.role))) return { error: "datos" };
  if (input.password && (input.password.length < 8 || input.password.length > 200)) {
    return { error: "password" };
  }
  if (actorId === input.id && !input.active) return { error: "self" };

  const target = await getStaffRole(input.id);
  if (!target) return { error: "datos" };

  const removesSuperAdmin =
    target.role === "super_admin" && (input.role !== "super_admin" || !input.active);
  if (removesSuperAdmin && (await countOtherActiveSuperAdmins(input.id)) < 1) {
    return { error: "last" };
  }

  if (actorId === input.id) {
    const currentPermissions = await permissionsForRole(target.role);
    const nextPermissions = await permissionsForRole(input.role);
    if (currentPermissions.includes("roles.manage") && !nextPermissions.includes("roles.manage")) {
      return { error: "permiso" };
    }
  }

  await updateStaffUser({
    id: input.id,
    role: input.role,
    active: input.active,
    fullName: fullName || null,
    passwordHash: input.password ? await hashPassword(input.password) : undefined,
  });
  if (input.estudioTipos) await replaceUserEstudioTipos(input.id, input.estudioTipos);
  if (input.password || !input.active) await deleteStaffSessions(input.id);
  if (!input.active) await clearImpersonationsOf(input.id);
  return { error: null, rotateSession: Boolean(input.password) && actorId === input.id };
}
