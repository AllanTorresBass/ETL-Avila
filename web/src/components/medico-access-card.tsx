import { MessageCircle } from "lucide-react";
import { can } from "@/lib/access";
import { getMedicoAccountForMedico, suggestMedicoLoginForId } from "@/lib/medico-account-data";
import { getCurrentUser } from "@/lib/session";
import { MedicoAccessPanel } from "@/components/medico-access-panel";

export async function MedicoAccessCard({
  medicoId,
  doctorName,
}: {
  medicoId: string;
  doctorName: string;
}) {
  const [account, suggestedLogin, user] = await Promise.all([
    getMedicoAccountForMedico(medicoId),
    suggestMedicoLoginForId(medicoId),
    getCurrentUser(),
  ]);
  const canImpersonate = Boolean(
    user && can(user.permissions, "users.impersonate") && !user.actor,
  );

  return (
    <section aria-labelledby="medico-access-title" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <h2 id="medico-access-title" className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
        <MessageCircle className="size-5 text-info" aria-hidden="true" />
        Acceso al portal de médicos
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        Los usuarios se asignan en lote al directorio. Desde aquí envías usuario y contraseña temporal por WhatsApp, o
        entras al portal como ese médico para revisar lo que él ve y pedir estudios en su nombre.
      </p>
      <MedicoAccessPanel
        medicoId={medicoId}
        doctorName={doctorName}
        suggestedLogin={suggestedLogin}
        canImpersonate={canImpersonate}
        account={
          account
            ? {
                login: account.login,
                active: account.active,
                passwordChanged: account.passwordChanged,
                lastLoginAt: account.lastLoginAt,
              }
            : null
        }
      />
    </section>
  );
}
