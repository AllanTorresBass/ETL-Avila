"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/access";
import {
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

const INTENTS = ["send", "reset", "deactivate", "activate"] as const;
type Intent = (typeof INTENTS)[number];

export async function manageMedicoAccess(_prev: MedicoAccessState, formData: FormData): Promise<MedicoAccessState> {
  const user = await getCurrentUser();
  if (!user || !can(user.permissions, "users.manage")) {
    return { error: "No tienes permiso para administrar accesos de médicos." };
  }

  const medicoId = String(formData.get("medicoId") || "");
  const intent = String(formData.get("intent") || "") as Intent;
  if (!INTENTS.includes(intent)) return { error: "Acción no válida." };

  const account = await getMedicoAccountForMedico(medicoId);
  let initialPassword: string | undefined;

  if (!account) {
    return {
      error:
        "Este médico todavía no tiene usuario en el portal. Ejecuta el seed de cuentas médicas (node scripts/seed_medico_accounts.mjs --apply) o espera a que se asigne en lote.",
    };
  }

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
    revalidatePath(`/medicos/${medicoId}`);
    return {
      notice: "Contraseña restablecida a la temporal. Ahora puedes usar «Enviar por WhatsApp».",
    };
  }

  if (intent === "send") {
    const revealed = revealMedicoInitialPassword(account.passwordChanged);
    if (!revealed) {
      return {
        error: "El médico ya cambió su contraseña. Restablece la contraseña y luego envía por WhatsApp.",
      };
    }
    initialPassword = revealed;
  }

  const url = `${await publicOrigin()}/medico/entrar`;
  revalidatePath(`/medicos/${medicoId}`);
  return {
    notice: "Listo para enviar por WhatsApp.",
    access: {
      url,
      qr: await qrDataUrl(url),
      login: account.login,
      initialPassword,
    },
  };
}
