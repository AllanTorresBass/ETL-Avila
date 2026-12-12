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
        <section
          aria-labelledby="initial-password-title"
          className="flex flex-col gap-3 rounded-2xl bg-warning-soft p-4 text-warning sm:flex-row sm:items-center sm:gap-4"
        >
          <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-background/60 sm:grid">
            <KeyRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="initial-password-title" className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="size-4 sm:hidden" aria-hidden="true" />
              Estás entrando con tu cédula como contraseña
            </h2>
            <p className="mt-0.5 text-sm text-pretty">
              Ponle una contraseña propia para que nadie más pueda entrar con tu número de cédula.
            </p>
          </div>
          <Link
            href="/portal/contrasena"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-background px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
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
