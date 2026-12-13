"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/access";
import {
  createMedicoAccount,
  getMedicoAccountForMedico,
  resetMedicoPassword,
  revealMedicoInitialPassword,
  setMedicoAccountActive,
} from "@/lib/medico-account-data";
import { publicOrigin } from "@/lib/public-origin";
import { qrDataUrl } from "@/lib/qr";
import { getCurrentUser } from "@/lib/session";

export type MedicoAccessState = {
  error?: string;
  notice?: string;
  access?: {
    url: string;
    qr: string;
    login: string;
    /** Present only while the doctor still uses the shared initial password. */
    initialPassword?: string;
  };
} | null;

const INTENTS = ["create", "reveal", "reset", "deactivate", "activate"] as const;
type Intent = (typeof INTENTS)[number];

export async function manageMedicoAccess(_prev: MedicoAccessState, formData: FormData): Promise<MedicoAccessState> {
  const user = await getCurrentUser();
  if (!user || !can(user.permissions, "users.manage")) {
    return { error: "No tienes permiso para administrar accesos de médicos." };
  }

  const medicoId = String(formData.get("medicoId") || "");
  const intent = String(formData.get("intent") || "") as Intent;
  if (!INTENTS.includes(intent)) return { error: "Acción no válida." };

  let account = await getMedicoAccountForMedico(medicoId);
  let initialPassword: string | undefined;

  if (intent === "create") {
    if (account) return { error: "Este médico ya tiene acceso al portal." };
    const created = await createMedicoAccount({ medicoId, createdBy: user.id });
    if (!created.ok) {
      const messages = {
        login_taken: "No se pudo asignar un usuario único a partir del nombre. Revisa la ficha.",
        exists: "Este médico ya tiene acceso al portal.",
        medico: "No se encontró al médico.",
        merged: "Este registro está fusionado. Abre la ficha canónica.",
        no_name: "El nombre del médico no alcanza para crear un usuario. Corrige el nombre en la ficha.",
        no_default_password:
          "Falta configurar MEDICO_DEFAULT_PASSWORD en el entorno (mínimo 8 caracteres).",
      } as const;
      return { error: messages[created.error] };
    }
    account = await getMedicoAccountForMedico(medicoId);
    initialPassword = created.initialPassword;
  }

  if (!account) return { error: "Este médico todavía no tiene acceso al portal." };

  if (intent === "deactivate" || intent === "activate") {
    await setMedicoAccountActive(account.id, intent === "activate");
    revalidatePath(`/medicos/${medicoId}`);
    return { notice: intent === "activate" ? "Acceso reactivado." : "Acceso desactivado. Se cerraron sus sesiones." };
  }

  if (!account.active) return { error: "El acceso está desactivado. Reactívalo primero." };

  if (intent === "reset") {
    const reset = await resetMedicoPassword(account.id);
    if (!reset.ok) {
      return {
        error:
          reset.error === "no_default_password"
            ? "Falta configurar MEDICO_DEFAULT_PASSWORD en el entorno (mínimo 8 caracteres)."
            : "No se pudo restablecer la contraseña.",
      };
    }
    account = { ...account, passwordChanged: false, login: reset.login };
    initialPassword = reset.initialPassword;
  }

  if (intent === "reveal") {
    const revealed = revealMedicoInitialPassword(account.passwordChanged);
    if (!revealed) {
      return {
        error: "El médico ya cambió su contraseña. Usa «Restablecer y enviar» para volver a la temporal.",
      };
    }
    initialPassword = revealed;
  }

  if (!initialPassword && !account.passwordChanged) {
    initialPassword = revealMedicoInitialPassword(false) ?? undefined;
  }

  const url = `${await publicOrigin()}/medico/entrar`;
  revalidatePath(`/medicos/${medicoId}`);
  return {
    notice:
      intent === "create"
        ? "Acceso creado."
        : intent === "reset"
          ? "Contraseña restablecida a la temporal."
          : "Listo para enviar por WhatsApp.",
    access: {
      url,
      qr: await qrDataUrl(url),
      login: account.login,
      initialPassword,
    },
  };
}
