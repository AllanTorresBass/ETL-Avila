"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/access";
import {
  createClientAccount,
  getClientAccountForPerson,
  issueClientInvite,
  resetClientAccess,
  setClientActive,
} from "@/lib/client-data";
import { INVITE_HOURS, isValidLogin, normalizeLogin } from "@/lib/client-rules";
import { publicOrigin } from "@/lib/public-origin";
import { qrDataUrl } from "@/lib/qr";
import { getCurrentUser } from "@/lib/session";

export type ClientAccessState = {
  error?: string;
  notice?: string;
  invite?: { url: string; qr: string; login: string; hours: number };
} | null;

const INTENTS = ["create", "invite", "reset", "deactivate", "activate"] as const;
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
    const login = normalizeLogin(String(formData.get("login") || ""));
    if (!isValidLogin(login)) {
      return { error: "El usuario debe tener entre 4 y 20 letras o números, sin espacios." };
    }
    const created = await createClientAccount({ personId, login, createdBy: user.id });
    if (!created.ok) {
      const messages = {
        login_taken: "Ese usuario ya lo usa otra persona. Prueba con otro.",
        exists: "Esta persona ya tiene acceso al portal.",
        person: "No se encontró a la persona.",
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

  if (intent === "reset") await resetClientAccess(account.id);
  if (!account.active) return { error: "El acceso está desactivado. Reactívalo primero." };

  const token = await issueClientInvite(account.id, user.id);
  const url = `${await publicOrigin()}/portal/activar/${token}`;
  revalidatePath(`/personas/${personId}`);
  return {
    notice: intent === "create" ? "Acceso creado." : "Enlace nuevo generado.",
    invite: { url, qr: await qrDataUrl(url), login: account.login, hours: INVITE_HOURS },
  };
}
