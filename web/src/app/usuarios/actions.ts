"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { createRole, deleteRole, replaceRolePermissions, setRoleActive, type RoleError } from "@/lib/role-data";
import { createStaffAccount, updateStaffAccount, type StaffAccountError } from "@/lib/user-data";

const ROLE_ERRORS: string[] = ["rol", "sistema", "en_uso", "permiso"];
const PERMISSIONS_VIEW = "/usuarios?vista=permisos";

function fail(code: StaffAccountError | RoleError): never {
  const base = ROLE_ERRORS.includes(code) ? `${PERMISSIONS_VIEW}&` : "/usuarios?";
  redirect(`${base}error=${code}`);
}

export async function createUser(formData: FormData) {
  await requirePermission("users.manage");
  const error = await createStaffAccount({
    email: String(formData.get("email") || ""),
    password: String(formData.get("password") || ""),
    role: String(formData.get("role") || ""),
    fullName: String(formData.get("full_name") || ""),
  });
  if (error) fail(error);
  redirect("/usuarios?ok=creada");
}

export async function updateUser(formData: FormData) {
  const actor = await requirePermission("users.manage");
  const id = String(formData.get("id") || "");
  const result = await updateStaffAccount(actor.id, {
    id,
    role: String(formData.get("role") || ""),
    active: formData.get("active") === "1",
    password: String(formData.get("password") || ""),
    fullName: String(formData.get("full_name") || ""),
  });
  if (result.error) fail(result.error);
  if (result.rotateSession) await createSession(id);
  redirect("/usuarios?ok=actualizada");
}

export async function createRoleAction(formData: FormData) {
  await requirePermission("roles.manage");
  const error = await createRole({
    name: String(formData.get("name") || ""),
    copyFromLector: formData.get("copy") === "lector",
  });
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}

export async function saveRoleAction(formData: FormData) {
  const actor = await requirePermission("roles.manage");
  const error = await replaceRolePermissions(
    actor.role,
    String(formData.get("role") || ""),
    formData.getAll("permission").map(String),
  );
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=matriz`);
}

export async function setRoleActiveAction(formData: FormData) {
  await requirePermission("roles.manage");
  const error = await setRoleActive(String(formData.get("role") || ""), formData.get("active") !== "0");
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}

export async function deleteRoleAction(formData: FormData) {
  await requirePermission("roles.manage");
  const error = await deleteRole(String(formData.get("role") || ""));
  if (error) fail(error);
  redirect(`${PERMISSIONS_VIEW}&ok=rol`);
}
