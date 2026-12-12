"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { claimInvite, findClientByLogin, findOpenInvite } from "@/lib/client-data";
import { PASSWORD_MESSAGES, normalizeLogin, passwordIssue } from "@/lib/client-rules";
import { createClientSession, destroyClientSession } from "@/lib/client-session";
import { clearLoginAttempts, registerLoginAttempt } from "@/lib/login-throttle";
import { LOGIN_WINDOW_MINUTES, clientIp } from "@/lib/login-throttle-rules";
import { hashPassword, verifyPassword } from "@/lib/password";

let dummyHash: string | null = null;

async function rejectHash(): Promise<string> {
  if (!dummyHash) dummyHash = await hashPassword("not-a-real-password");
  return dummyHash;
}

export type PortalFormState = { error: string; attempt: number } | null;

export async function clientSignIn(prev: PortalFormState, formData: FormData): Promise<NonNullable<PortalFormState>> {
  const login = normalizeLogin(String(formData.get("login") || ""));
  const password = String(formData.get("password") || "");
  const attempt = (prev?.attempt ?? 0) + 1;
  const failed = { error: "El usuario o la contraseña no coinciden. Revísalos e intenta de nuevo.", attempt };

  // The "c:" prefix keeps client attempts apart from staff e-mail attempts in the shared throttle table.
  const throttleKey = `c:${login}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.`, attempt };
  }

  const account = await findClientByLogin(login);
  const valid = await verifyPassword(password, account?.passwordHash || (await rejectHash()));
  if (!account || !account.active || !account.activated || !valid) return failed;

  await clearLoginAttempts(throttleKey);
  await createClientSession(account.id);
  redirect("/portal");
}

export async function activateAccount(prev: PortalFormState, formData: FormData): Promise<NonNullable<PortalFormState>> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const attempt = (prev?.attempt ?? 0) + 1;

  const invite = await findOpenInvite(token);
  if (!invite) {
    return { error: "Este enlace ya no es válido. Pide uno nuevo en la clínica.", attempt };
  }
  const issue = passwordIssue(password, confirm, invite.login);
  if (issue) return { error: PASSWORD_MESSAGES[issue], attempt };

  const clientId = await claimInvite(token, await hashPassword(password));
  if (!clientId) return { error: "Este enlace ya no es válido. Pide uno nuevo en la clínica.", attempt };

  await createClientSession(clientId);
  redirect("/portal");
}

export async function clientSignOut() {
  await destroyClientSession();
  redirect("/portal/entrar");
}
