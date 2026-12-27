"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findCedulaPersonForLogin, findClientByLogin, getClientCredentials, openClientAccount, setClientPassword } from "@/lib/client-data";
import { PASSWORD_MESSAGES, canonicalLogin, normalizeLogin, passwordAttempts, passwordIsInitialCedula, passwordIssue } from "@/lib/client-rules";
import { redeemQrLoginToken } from "@/lib/client-qr-login";
import { createClientSession, destroyClientSession, getCurrentClient } from "@/lib/client-session";
import { clearLoginAttempts, registerLoginAttempt } from "@/lib/login-throttle";
import { LOGIN_WINDOW_MINUTES, clientIp } from "@/lib/login-throttle-rules";
import { hashPassword, verifyPassword } from "@/lib/password";

let dummyHash: string | null = null;

async function rejectHash(): Promise<string> {
  if (!dummyHash) dummyHash = await hashPassword("not-a-real-password");
  return dummyHash;
}

async function passwordMatches(password: string, hash: string, passwordChanged: boolean): Promise<boolean> {
  for (const candidate of passwordAttempts(password, passwordChanged)) {
    if (await verifyPassword(candidate, hash)) return true;
  }
  return false;
}

export type PortalFormState = { error: string; attempt: number } | null;

export async function clientSignIn(prev: PortalFormState, formData: FormData): Promise<NonNullable<PortalFormState>> {
  const login = canonicalLogin(normalizeLogin(String(formData.get("login") || "")));
  const password = String(formData.get("password") || "");
  const attempt = (prev?.attempt ?? 0) + 1;
  const failed = { error: "La cédula o la contraseña no coinciden. Revísalas e intenta de nuevo.", attempt };

  // The "c:" prefix keeps client attempts apart from staff e-mail attempts in the shared throttle table.
  const throttleKey = `c:${login}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.`, attempt };
  }

  const account = await findClientByLogin(login);
  if (account) {
    const valid = await passwordMatches(password, account.passwordHash || (await rejectHash()), account.passwordChanged);
    if (!account.active || !account.activated || !valid) return failed;
    await clearLoginAttempts(throttleKey);
    await createClientSession(account.id);
    redirect("/portal");
  }

  // No staff account yet. A matching stored cédula opens one on this attempt.
  if (!passwordIsInitialCedula(password, login)) {
    await verifyPassword(password, await rejectHash());
    return failed;
  }
  const person = await findCedulaPersonForLogin(login);
  if (!person) {
    await verifyPassword(password, await rejectHash());
    return failed;
  }

  const opened = await openClientAccount(person.id);
  if (!opened.ok) {
    const raced = await findClientByLogin(login);
    const racedOk =
      raced != null &&
      raced.active &&
      raced.activated &&
      (await passwordMatches(password, raced.passwordHash || (await rejectHash()), raced.passwordChanged));
    if (!racedOk || !raced) return failed;
    await clearLoginAttempts(throttleKey);
    await createClientSession(raced.id);
    redirect("/portal");
  }

  await clearLoginAttempts(throttleKey);
  await createClientSession(opened.clientId);
  redirect("/portal");
}

export type QrSignInState = { error: string } | null;

/** Redeems a staff-issued QR token. A POST, so link previews and scanners that only GET the page never use it up. */
export async function qrSignIn(_prev: QrSignInState, formData: FormData): Promise<NonNullable<QrSignInState>> {
  const token = String(formData.get("token") || "");

  // The token is 256 random bits, so guessing is hopeless; this only caps noise from one address.
  const { blocked } = await registerLoginAttempt("q:scan", clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.` };
  }

  const clientId = await redeemQrLoginToken(token);
  if (!clientId) {
    return { error: "Este código venció o ya se usó. Pide uno nuevo en la clínica o entra con tu cédula." };
  }
  await createClientSession(clientId);
  redirect("/portal");
}

export type ChangePasswordState = { error?: string; done?: boolean; attempt: number } | null;

export async function changeClientPassword(
  prev: ChangePasswordState,
  formData: FormData,
): Promise<NonNullable<ChangePasswordState>> {
  const client = await getCurrentClient();
  if (!client) redirect("/portal/entrar");

  const current = String(formData.get("current") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const attempt = (prev?.attempt ?? 0) + 1;

  // Guessing the current password from a stolen session is throttled like a sign-in.
  const throttleKey = `p:${client.clientId}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.`, attempt };
  }

  const credentials = await getClientCredentials(client.clientId);
  const currentOk =
    credentials?.passwordHash != null &&
    (await passwordMatches(current, credentials.passwordHash, credentials.passwordChanged));
  if (!currentOk) return { error: "La contraseña actual no es correcta.", attempt };
  await clearLoginAttempts(throttleKey);

  const issue = passwordIssue(password, confirm, client.login);
  if (issue) return { error: PASSWORD_MESSAGES[issue], attempt };

  await setClientPassword(client.clientId, await hashPassword(password));
  await createClientSession(client.clientId);
  return { done: true, attempt };
}

export async function clientSignOut() {
  await destroyClientSession();
  redirect("/portal/entrar");
}
