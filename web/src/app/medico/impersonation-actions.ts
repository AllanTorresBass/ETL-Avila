"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@/lib/access";
import { getMedicoAccountForMedico } from "@/lib/medico-account-data";
import { createMedicoImpersonationSession, destroyMedicoSession, getCurrentMedico } from "@/lib/medico-session";
import { getCurrentUser } from "@/lib/session";

/**
 * Staff opens the doctor portal as that médico.
 * Sets the medico cookie; the staff cookie stays so leaving returns to the reader.
 */
export async function startMedicoImpersonation(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.actor || !can(user.permissions, "users.impersonate")) {
    redirect(`/medicos/${String(formData.get("medicoId") || "")}?error=impersonar`);
  }

  const medicoId = String(formData.get("medicoId") || "");
  const account = await getMedicoAccountForMedico(medicoId);
  if (!account) redirect(`/medicos/${medicoId}?error=sin_acceso`);
  if (!account.active) redirect(`/medicos/${medicoId}?error=inactiva`);

  await createMedicoImpersonationSession(account.id, user.id);
  revalidatePath("/medico", "layout");
  redirect("/medico");
}

/** Leave the doctor portal view and return to the médico ficha (or /medicos). */
export async function stopMedicoImpersonation() {
  const medico = await getCurrentMedico();
  if (!medico?.actor) {
    await destroyMedicoSession();
    redirect("/medicos");
  }
  const { medicoId } = await destroyMedicoSession();
  revalidatePath("/medico", "layout");
  redirect(medicoId ? `/medicos/${medicoId}` : "/medicos");
}
