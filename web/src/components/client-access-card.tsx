import { Smartphone } from "lucide-react";
import { getClientAccountForPerson } from "@/lib/client-data";
import { suggestLogin } from "@/lib/client-rules";
import { ClientAccessPanel } from "@/components/client-access-panel";

export async function ClientAccessCard({
  personId,
  fullName,
  identityNumber,
  identityType,
}: {
  personId: string;
  fullName: string | null;
  identityNumber: string | null;
  identityType: string | null;
}) {
  const account = await getClientAccountForPerson(personId);

  return (
    <section aria-labelledby="client-access-title" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <h2 id="client-access-title" className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
        <Smartphone className="size-5 text-info" aria-hidden="true" />
        Acceso al portal del cliente
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        El cliente entra desde su teléfono y ve solo su propia información: citas, facturas, autorizaciones, estudios y documentos.
      </p>
      <ClientAccessPanel
        personId={personId}
        clientName={fullName?.trim() ?? ""}
        suggestedLogin={suggestLogin(identityNumber, identityType)}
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
