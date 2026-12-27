import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MedicoConsultWorkspace } from "@/components/medico-consult-workspace";
import { listCitaAssigneeCatalog } from "@/lib/cita-data";
import { getMedicoConsultWorkspace } from "@/lib/consult-care-data";
import { getCurrentMedico } from "@/lib/medico-session";

export const metadata: Metadata = {
  title: "Consulta · Portal de médicos · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  vacio: "Completa el texto o elige al menos una línea antes de publicar.",
  duplicado: "Esa línea ya está pedida en esta consulta.",
  catalogo: "Esa opción no está en el catálogo.",
  estado: "Solo puedes escribir en una consulta confirmada o realizada.",
  permiso: "No puedes escribir en esta consulta.",
  datos: "No se pudo guardar. Revisa los datos e intenta de nuevo.",
};

const OK: Record<string, string> = {
  borrador: "Borrador guardado. El paciente y el personal todavía no lo ven.",
  indicacion: "Indicaciones publicadas.",
  tratamiento: "Tratamientos publicados. El personal puede aplicarlos.",
  orden: "Estudios publicados. Recepción los agenda.",
  cancelada: "Línea cancelada.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function MedicoConsultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[]; seccion?: string | string[] }>;
}) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");

  const { id } = await params;
  const sp = await searchParams;
  const workspace = await getMedicoConsultWorkspace(medico.medicoId, id);
  if (!workspace) notFound();

  const impersonating = Boolean(medico.actor);
  const catalog = workspace.canWrite ? await listCitaAssigneeCatalog() : null;
  const error = first(sp.error);
  const ok = first(sp.ok);

  return (
    <div className="space-y-5">
      <Link
        href="/medico?tab=citas"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a mis citas
      </Link>

      {ok && OK[ok] ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {OK[ok]}
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[error]}
        </p>
      ) : null}

      <MedicoConsultWorkspace workspace={workspace} catalog={catalog} impersonating={impersonating} />
    </div>
  );
}
