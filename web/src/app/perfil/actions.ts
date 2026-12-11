"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearLoginAttempts, registerLoginAttempt } from "@/lib/login-throttle";
import { clientIp } from "@/lib/login-throttle-rules";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  closeOtherSessions,
  closeOwnSession,
  getOwnPasswordHash,
  replaceOwnPassword,
  updateOwnName,
} from "@/lib/profile-data";
import { checkNewPassword, cleanName, isUuid } from "@/lib/profile-rules";
import { getCurrentSessionHash, getCurrentUser } from "@/lib/session";

const SECURITY = "/perfil?vista=seguridad";

async function requireSession() {
  const user = await getCurrentUser();
  const sessionHash = await getCurrentSessionHash();
  if (!user || !sessionHash) redirect("/sign-in");
  return { user, sessionHash };
}

export async function updateProfile(formData: FormData) {
  const { user } = await requireSession();
  const result = cleanName(String(formData.get("full_name") || ""));
  if ("error" in result) redirect("/perfil?error=nombre");
  await updateOwnName(user.id, result.name);
  redirect("/perfil?ok=perfil");
}

export async function changePassword(formData: FormData) {
  const { user, sessionHash } = await requireSession();
  const input = {
    current: String(formData.get("current_password") || ""),
    next: String(formData.get("new_password") || ""),
    confirm: String(formData.get("confirm_password") || ""),
  };
  const invalid = checkNewPassword(input);
  if (invalid) redirect(`${SECURITY}&error=${invalid}`);

  const throttleKey = `perfil:${user.email}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) redirect(`${SECURITY}&error=bloqueado`);

  const storedHash = await getOwnPasswordHash(user.id);
  if (!storedHash || !(await verifyPassword(input.current, storedHash))) {
    redirect(`${SECURITY}&error=actual`);
  }

  await replaceOwnPassword(user.id, await hashPassword(input.next), sessionHash);
  await clearLoginAttempts(throttleKey);
  redirect(`${SECURITY}&ok=clave`);
}

export async function closeOtherSessionsAction() {
  const { user, sessionHash } = await requireSession();
  await closeOtherSessions(user.id, sessionHash);
  redirect(`${SECURITY}&ok=sesiones`);
}

export async function closeSessionAction(formData: FormData) {
  const { user, sessionHash } = await requireSession();
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) redirect(`${SECURITY}&error=sesion`);
  await closeOwnSession(user.id, id, sessionHash);
  redirect(`${SECURITY}&ok=sesion`);
}
