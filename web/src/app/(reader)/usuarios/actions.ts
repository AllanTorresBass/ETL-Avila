"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import type { Permission } from "@/lib/access";
import { shouldMintSession, viewingAnotherAccount } from "@/lib/impersonation-rules";
import { createSession } from "@/lib/session";
import { createRole, deleteRole, replaceRolePermissions, setRoleActive, type RoleError } from "@/lib/role-data";
import { createStaffAccount, parseEstudioTipoGrants, updateStaffAccount, type StaffAccountError } from "@/lib/user-data";
import type { SessionUser } from "@/lib/session-db";

const ROLE_ERRORS: string[] = ["rol", "sistema", "en_uso", "permiso"];
const PERMISSIONS_VIEW = "/usuarios?vista=permisos";

function fail(code: StaffAccountError | RoleError): never {
  const base = ROLE_ERRORS.includes(code) ? `${PERMISSIONS_VIEW}&` : "/usuarios?";
  redirect(`${base}error=${code}`);
}

/** Acceso writes use the signed-in admin. The viewed account must not mint a new cookie. */
async function requireOwnPermission(permission: Permission): Promise<SessionUser> {
  const user = await requirePermission(permission);
  if (viewingAnotherAccount(user.actor)) redirect("/usuarios?error=vista");
  return user;
}

export async function createUser(formData: FormData) {
  await requireOwnPermission("users.manage");
  const error = await createStaffAccount({
    email: String(formData.get("email") || ""),
    password: String(formData.get("password") || ""),
    role: String(formData.get("role") || ""),
    fullName: String(formData.get("full_name") || ""),
    estudioTipos: parseEstudioTipoGrants(
      formData.getAll("dept").map(String),
      formData.getAll("dept_manage").map(String),
    ),
  });
  if (error) fail(error);
  redirect("/usuarios?ok=creada");
}

export async function updateUser(formData: FormData) {
  const actor = await requireOwnPermission("users.manage");
  const id = String(formData.get("id") || "");
  const result = await updateStaffAccount(actor.id, {
    id,
    role: String(formData.get("role") || ""),
    active: formData.get("active") === "1",
    password: String(formData.get("password") || ""),
    fullName: String(formData.get("full_name") || ""),
    estudioTipos: parseEstudioTipoGrants(
      formData.getAll("dept").map(String),
      formData.getAll("dept_manage").map(String),
    ),
  });
  if (result.error) fail(result.error);
  if (shouldMintSession(result.rotateSession, viewingAnotherAccount(actor.actor))) await createSession(id);
  redirect("/usuarios?ok=actualizada");
}

export async function createRoleAction(formData: FormData) {
  await requireOwnPermission("roles.manage");
  const error = await createRole({
    name: String(formData.get("name") || ""),
    copyFromLector: formData.get("copy") === "lector",
  });
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}

export async function saveRoleAction(formData: FormData) {
  const actor = await requireOwnPermission("roles.manage");
  const error = await replaceRolePermissions(
    actor.role,
    String(formData.get("role") || ""),
    formData.getAll("permission").map(String),
  );
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=matriz`);
}

export async function setRoleActiveAction(formData: FormData) {
  await requireOwnPermission("roles.manage");
  const error = await setRoleActive(String(formData.get("role") || ""), formData.get("active") !== "0");
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}

export async function deleteRoleAction(formData: FormData) {
  await requireOwnPermission("roles.manage");
  const error = await deleteRole(String(formData.get("role") || ""));
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}
