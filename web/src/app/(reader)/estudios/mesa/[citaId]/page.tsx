import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, ScanLine, UserRound } from "lucide-react";
import { MesaResultFiles } from "@/components/mesa-result-files";
import { MesaStatusActions } from "@/components/mesa-status-actions";
import { MesaWorkflow } from "@/components/mesa-workflow";
import { PageHeader } from "@/components/page-header";
import { ResultadoUploadForm } from "@/components/resultado-upload-form";
import { SectionCard } from "@/components/section-card";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, CITA_STATUS_TONES, citaIsOpen } from "@/lib/cita-labels";
import { canManageEstudioTipo, hasEstudioDesk } from "@/lib/estudio-desk-access";
import { getDeskCita } from "@/lib/estudio-desk-data";
import { resultadoUploadAllowed } from "@/lib/estudio-resultado-rules";
import { formatDateEs } from "@/lib/format";
import { mesaNextStepCopy } from "@/lib/mesa-desk";
import { replaceResultadoAction, uploadResultadoAction } from "../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  falta: "Elige un archivo.",
  peso: "El archivo pesa más de 10 MB.",
  tipo: "Usa una imagen JPEG, PNG o WebP, o un PDF.",
  fallo: "No se pudo guardar el archivo. Inténtalo de nuevo.",
  archivo: "Ese archivo no se pudo guardar.",
  permiso: "Tu cuenta no puede gestionar resultados de este departamento.",
  estado: "El resultado se adjunta cuando la cita está confirmada o realizada.",
  datos: "No se encontró la cita.",
  horario: "La hora de fin tiene que ser después del inicio, el mismo día.",
  asignacion: "Elige la especialidad y un médico de esa lista, o un servicio del catálogo.",
  solape: "Ese médico ya tiene una cita en ese horario.",
  enlace: "Ese estudio o esa atención no existe. El estado no cambió.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Cita de estudio · Panel · Ávila GPS", description: "Cita de un departamento de estudio." };
}

export default async function EstudioMesaCitaPage({
  params,
  searchParams,
}: {
  params: Promise<{ citaId: string }>;
  searchParams: Promise<{ error?: string | string[]; ok?: string | string[] }>;
}) {
  const user = await requirePermission("estudios.read");
  if (!hasEstudioDesk(user)) redirect("/forbidden");
  const { citaId } = await params;
  const cita = await getDeskCita(user, citaId);
  if (!cita) {
    const { getCita } = await import("@/lib/cita-data");
    const raw = await getCita(citaId);
    if (raw?.estudio_tipo_code) redirect("/forbidden");
    notFound();
  }
  const sp = await searchParams;
  const error = first(sp.error);
  const ok = first(sp.ok);
  const canManageCita = can(user.permissions, "citas.manage");
  const canManageResult = canManageEstudioTipo(user, cita.estudio_tipo_code);
  const open = citaIsOpen(cita.status);
  const canUpload = canManageResult && resultadoUploadAllowed(cita.status);
  const returnTo = `/estudios/mesa/${cita.id}`;
  const fileCount = cita.archivos.length;
  const next = mesaNextStepCopy({
    status: cita.status,
    fileCount,
    canManageCita,
    canUpload,
  });
  const canSeePerson = can(user.permissions, "personas.read");
  const canSeeAgenda = can(user.permissions, "citas.read");
  const uploadIsPrimary = canUpload && fileCount === 0 && cita.status !== "cancelada" && cita.status !== "no_asistio";

  return (
    <div className="space-y-6">
      <Link
        href={`/estudios/mesa?familia=${cita.estudio_tipo_code}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a {cita.estudio_tipo_name}
      </Link>
      <PageHeader
        eyebrow="Panel de estudios"
        title={cita.person_name}
        description={`${formatDateEs(cita.day_label)} · ${cita.time_label}–${cita.end_label} · ${cita.estudio_tipo_name}`}
        badges={[{ label: CITA_STATUS_LABELS[cita.status], className: `rounded-full px-3 py-1 text-xs font-medium ${CITA_STATUS_TONES[cita.status]}` }]}
        help="Sigue el recuadro de siguiente paso. El resultado se guarda en esta cita y también en la ficha de la persona."
      />
      {ok ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {ok === "archivo" ? "Resultado guardado." : ok === "reemplazo" ? "Archivo reemplazado." : "Estado actualizado."}
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[error]}
        </p>
      ) : null}

      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="siguiente-paso">
        <p className="text-xs font-medium tracking-wide text-brand uppercase">Siguiente paso</p>
        <h2 id="siguiente-paso" className="mt-1 text-xl font-semibold tracking-tight">
          {next.title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{next.text}</p>
      </section>

      <MesaWorkflow status={cita.status} fileCount={fileCount} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <SectionCard title="Estudio" description="Datos de esta cita en tu departamento.">
          <dl className="grid gap-3">
            <div className="flex items-start gap-3 rounded-2xl bg-muted/40 px-4 py-3">
              <ScanLine aria-hidden="true" className="mt-0.5 size-4 text-brand" />
              <div>
                <dt className="text-xs text-muted-foreground">Examen</dt>
                <dd className="text-sm font-medium">{cita.exam_label || "Sin examen específico"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-muted/40 px-4 py-3">
              <CalendarDays aria-hidden="true" className="mt-0.5 size-4 text-brand" />
              <div>
                <dt className="text-xs text-muted-foreground">Horario</dt>
                <dd className="text-sm font-medium">
                  {formatDateEs(cita.day_label)} · {cita.time_label}–{cita.end_label}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-muted/40 px-4 py-3">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 text-brand" />
              <div>
                <dt className="text-xs text-muted-foreground">Lugar</dt>
                <dd className="text-sm font-medium">{CITA_PLACE_LABELS[cita.place]}</dd>
              </div>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {canSeePerson ? (
              <Link
                href={`/personas/${cita.person_id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-brand hover:bg-secondary"
              >
                <UserRound aria-hidden="true" className="size-4" />
                Ver ficha
              </Link>
            ) : null}
            {canSeeAgenda ? (
              <Link
                href={`/citas/${cita.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-brand hover:bg-secondary"
              >
                <CalendarDays aria-hidden="true" className="size-4" />
                Ver en la agenda
              </Link>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Resultado"
          description={
            fileCount > 0
              ? "El archivo queda también en la ficha de la persona."
              : "Adjunta la imagen o el PDF cuando el estudio esté listo."
          }
        >
          <div className="space-y-4">
            <MesaResultFiles
              files={cita.archivos}
              citaId={cita.id}
              canReplace={canUpload}
              replaceAction={replaceResultadoAction}
            />
            {canUpload ? (
              <ResultadoUploadForm
                citaId={cita.id}
                action={uploadResultadoAction}
                submitLabel={fileCount > 0 ? "Agregar otro archivo" : "Guardar resultado"}
                emphasis={uploadIsPrimary ? "primary" : "secondary"}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {cita.status === "solicitada"
                  ? "Confirma la cita antes de adjuntar el resultado."
                  : cita.status === "cancelada" || cita.status === "no_asistio"
                    ? "Esta cita está cerrada. No se puede adjuntar un resultado."
                    : "Tu cuenta puede ver este departamento. Para adjuntar el resultado hace falta el permiso de gestión."}
              </p>
            )}
          </div>
        </SectionCard>
      </div>

      {canManageCita && open ? (
        <SectionCard title="Cerrar o cambiar el estado" description="Usa estas acciones cuando el estudio ya no sigue abierto.">
          <MesaStatusActions citaId={cita.id} status={cita.status} returnTo={returnTo} fileCount={fileCount} />
        </SectionCard>
      ) : null}
    </div>
  );
}
