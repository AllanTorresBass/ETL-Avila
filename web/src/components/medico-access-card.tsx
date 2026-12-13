import { MessageCircle } from "lucide-react";
import { getMedicoAccountForMedico, suggestMedicoLoginForId } from "@/lib/medico-account-data";
import { MedicoAccessPanel } from "@/components/medico-access-panel";

export async function MedicoAccessCard({
  medicoId,
  doctorName,
}: {
  medicoId: string;
  doctorName: string;
}) {
  const [account, suggestedLogin] = await Promise.all([
    getMedicoAccountForMedico(medicoId),
    suggestMedicoLoginForId(medicoId),
  ]);

  return (
    <section aria-labelledby="medico-access-title" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <h2 id="medico-access-title" className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
        <MessageCircle className="size-5 text-info" aria-hidden="true" />
        Acceso al portal de médicos
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        Crea el usuario del médico y envía usuario y contraseña temporal por WhatsApp. El médico solo verá su propia
        información.
      </p>
      <MedicoAccessPanel
        medicoId={medicoId}
        doctorName={doctorName}
        suggestedLogin={suggestedLogin}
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
