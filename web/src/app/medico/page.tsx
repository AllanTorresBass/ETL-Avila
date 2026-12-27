import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { MedicoPortalSections } from "@/components/medico-portal-sections";
import { DEFAULT_PAGE_SIZE, parsePage } from "@/components/pagination";
import { getMedicoCredentials } from "@/lib/medico-account-data";
import { getMedicoPortal } from "@/lib/medico-portal-data";
import { getCurrentMedico } from "@/lib/medico-session";

export const metadata: Metadata = {
  title: "Mi perfil · Portal de médicos · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

type MedicoTabId = "perfil" | "citas" | "ordenes" | "pacientes" | "informes" | "otras";

function isMedicoTabId(value: string | undefined): value is MedicoTabId {
  return (
    value === "perfil" ||
    value === "citas" ||
    value === "ordenes" ||
    value === "pacientes" ||
    value === "informes" ||
    value === "otras"
  );
}

function resolveTab(sp: { tab?: string; informes?: string; otras?: string }): MedicoTabId {
  if (isMedicoTabId(sp.tab)) return sp.tab;
  if (parsePage(sp.informes) > 1) return "informes";
  if (parsePage(sp.otras) > 1) return "otras";
  return "perfil";
}

export default async function MedicoPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; informes?: string; otras?: string; dia?: string; desde?: string; hasta?: string }>;
}) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");

  const sp = await searchParams;
  const tab = resolveTab(sp);
  const [portal, credentials] = await Promise.all([
    getMedicoPortal(medico.medicoId, {
      informesPage: parsePage(sp.informes),
      otrasPage: parsePage(sp.otras),
      pageSize: DEFAULT_PAGE_SIZE,
      citaDia: sp.dia,
      citaDesde: sp.desde,
      citaHasta: sp.hasta,
    }),
    getMedicoCredentials(medico.accountId),
  ]);
  if (!portal) redirect("/medico/entrar");

  const impersonating = Boolean(medico.actor);
  const usingInitialPassword = !impersonating && credentials?.passwordChanged === false;
  const listParams = { tab, informes: sp.informes, otras: sp.otras, dia: sp.dia, desde: sp.desde, hasta: sp.hasta };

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
              Estás entrando con la contraseña temporal
            </h2>
            <p className="mt-0.5 text-sm text-pretty">
              Ponle una contraseña propia para que nadie más pueda entrar con la clave que te enviaron por WhatsApp.
            </p>
          </div>
          <Link
            href="/medico/contrasena"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-background px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cambiar contraseña
          </Link>
        </section>
      ) : null}

      <MedicoPortalSections portal={portal} tab={tab} listParams={listParams} />

      {!impersonating && !usingInitialPassword ? (
        <div className="flex justify-center">
          <Link href="/medico/contrasena" className={linkClass}>
            <KeyRound className="size-4" aria-hidden="true" />
            Cambiar contraseña
          </Link>
        </div>
      ) : null}
    </div>
  );
}
