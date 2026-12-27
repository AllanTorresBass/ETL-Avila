"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/access";
import {
  createClientAccount,
  getClientAccountForPerson,
  resetClientPassword,
  setClientActive,
} from "@/lib/client-data";
import { issueQrLoginToken } from "@/lib/client-qr-login";
import { QR_LOGIN_TTL_MINUTES, qrLoginPath } from "@/lib/client-qr-rules";
import { publicOrigin } from "@/lib/public-origin";
import { qrDataUrl } from "@/lib/qr";
import { getCurrentUser } from "@/lib/session";

export type ClientAccessState = {
  error?: string;
  notice?: string;
  access?: {
    url: string;
    qr: string;
    login: string;
    expiresInMinutes: number;
    /** ISO time the QR stops working, taken before the token is issued so it is never later than the real expiry. */
    expiresAt: string;
    /** The portal sign-in page without the token, safe to print as the fallback address. */
    portalUrl: string;
    /** True while the password is still the cédula, so the printed card may say so. */
    passwordIsLogin: boolean;
  };
} | null;

const INTENTS = ["create", "qr", "reset", "deactivate", "activate"] as const;
type Intent = (typeof INTENTS)[number];

export async function manageClientAccess(_prev: ClientAccessState, formData: FormData): Promise<ClientAccessState> {
  const user = await getCurrentUser();
  if (!user || !(can(user.permissions, "users.manage") || can(user.permissions, "citas.manage"))) {
    return { error: "No tienes permiso para administrar accesos de clientes." };
  }

  const personId = String(formData.get("personId") || "");
  const intent = String(formData.get("intent") || "") as Intent;
  if (!INTENTS.includes(intent)) return { error: "Acción no válida." };

  let account = await getClientAccountForPerson(personId);

  if (intent === "create") {
    if (account) return { error: "Esta persona ya tiene acceso al portal." };
    const created = await createClientAccount({ personId, createdBy: user.id });
    if (!created.ok) {
      const messages = {
        login_taken: "Ya existe otro acceso con esa cédula. Revisa que no haya una persona duplicada.",
        exists: "Esta persona ya tiene acceso al portal.",
        person: "No se encontró a la persona.",
        no_identity:
          "Esta persona no tiene una cédula válida (entre 4 y 20 letras o números). Corrígela en su ficha y vuelve a intentar.",
      } as const;
      return { error: messages[created.error] };
    }
    account = await getClientAccountForPerson(personId);
  }

  if (!account) return { error: "Esta persona todavía no tiene acceso al portal." };

  if (intent === "deactivate" || intent === "activate") {
    await setClientActive(account.id, intent === "activate");
    revalidatePath(`/personas/${personId}`);
    return { notice: intent === "activate" ? "Acceso reactivado." : "Acceso desactivado. Se cerraron sus sesiones." };
  }

  if (!account.active) return { error: "El acceso está desactivado. Reactívalo primero." };
  if (intent === "reset") await resetClientPassword(account.id);

  const expiresAt = new Date(Date.now() + QR_LOGIN_TTL_MINUTES * 60_000).toISOString();
  const token = await issueQrLoginToken(account.id, user.id);
  const origin = await publicOrigin();
  const url = `${origin}${qrLoginPath(token)}`;
  revalidatePath(`/personas/${personId}`);
  return {
    notice:
      intent === "create"
        ? "Acceso creado."
        : intent === "reset"
          ? "La contraseña volvió a ser su cédula."
          : "Código QR listo.",
    access: {
      url,
      qr: await qrDataUrl(url),
      login: account.login,
      expiresInMinutes: QR_LOGIN_TTL_MINUTES,
      expiresAt,
      portalUrl: `${origin}/portal/entrar`,
      passwordIsLogin: intent === "reset" || !account.passwordChanged,
    },
  };
}
