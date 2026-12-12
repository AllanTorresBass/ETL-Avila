import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { getClientCredentials } from "@/lib/client-data";
import { getClientPortal } from "@/lib/client-portal-data";
import { getCurrentClient } from "@/lib/client-session";
import { PortalSections } from "@/components/portal-sections";

export const metadata: Metadata = {
  title: "Mi información · Mi portal · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

export default async function ClientPortalPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/portal/entrar");

  const [portal, credentials] = await Promise.all([
    getClientPortal(client.personId),
    getClientCredentials(client.clientId),
  ]);
  if (!portal) redirect("/portal/entrar");

  const usingInitialPassword = credentials?.passwordChanged === false;

  return (
    <div className="space-y-6">
      {usingInitialPassword ? (
        <section aria-labelledby="initial-password-title" className="rounded-3xl border border-border bg-card p-5">
          <h2 id="initial-password-title" className="flex items-center gap-2 text-base font-medium">
            <KeyRound className="size-4 text-info" aria-hidden="true" />
            Estás entrando con tu cédula como contraseña
          </h2>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            Si quieres, ponle una contraseña propia para que nadie más pueda entrar con tu número de cédula.
          </p>
          <Link href="/portal/contrasena" className={linkClass}>
            Cambiar contraseña
          </Link>
        </section>
      ) : null}
      <PortalSections portal={portal} />
      {!usingInitialPassword ? (
        <div className="flex justify-center">
          <Link href="/portal/contrasena" className={linkClass}>
            <KeyRound className="size-4" aria-hidden="true" />
            Cambiar contraseña
          </Link>
        </div>
      ) : null}
    </div>
  );
}
