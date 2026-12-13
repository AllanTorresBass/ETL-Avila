"use server";

import { del, put } from "@vercel/blob";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkAvatar, isAvatarPathname } from "@/lib/avatar-rules";
import { ensureEnv } from "@/lib/env";
import { clearLoginAttempts, registerLoginAttempt } from "@/lib/login-throttle";
import { clientIp } from "@/lib/login-throttle-rules";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  closeOtherSessions,
  closeOwnSession,
  getOwnPasswordHash,
  replaceAvatarPathname,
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
  if (user.actor) redirect("/perfil?error=vista");
  return { user, sessionHash };
}

export async function updateProfile(formData: FormData) {
  const { user } = await requireSession();
  const result = cleanName(String(formData.get("full_name") || ""));
  if ("error" in result) redirect("/perfil?error=nombre");
  await updateOwnName(user.id, result.name);
  redirect("/perfil?ok=perfil");
}

async function deleteBlobQuietly(pathname: string | null) {
  if (!pathname) return;
  try {
    await del(pathname, { token: process.env.BLOB_READ_WRITE_TOKEN });
  } catch {
    // The profile already points at the new image; an orphaned old file is harmless.
  }
}

export async function uploadAvatar(formData: FormData) {
  const { user } = await requireSession();
  const file = formData.get("avatar");
  if (!(file instanceof File)) redirect("/perfil?error=foto-falta");

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const check = checkAvatar(file.size, head);
  if (!check.ok) redirect(`/perfil?error=foto-${check.error}`);

  ensureEnv();
  let previous: string | null;
  try {
    const blob = await put(`avatars/${user.id}.${check.type.extension}`, file, {
      access: "private",
      contentType: check.type.contentType,
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    previous = await replaceAvatarPathname(user.id, blob.pathname);
  } catch {
    redirect("/perfil?error=foto-fallo");
  }
  if (isAvatarPathname(previous, user.id)) await deleteBlobQuietly(previous);
  redirect("/perfil?ok=foto");
}

export async function removeAvatar() {
  const { user } = await requireSession();
  ensureEnv();
  const previous = await replaceAvatarPathname(user.id, null);
  if (isAvatarPathname(previous, user.id)) await deleteBlobQuietly(previous);
  redirect("/perfil?ok=foto-quitada");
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
