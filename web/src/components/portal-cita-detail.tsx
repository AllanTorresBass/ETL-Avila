import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock, MapPin, Stethoscope } from "lucide-react";
import { ConsultCareRead } from "@/components/consult-care-read";
import { PortalResultFiles } from "@/components/portal-result-files";
import type { PublishedConsultCare, PublishedConsultRef } from "@/lib/consult-care-data";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS } from "@/lib/cita-labels";
import type { CitaRow } from "@/lib/cita-data";
import type { PortalResultFile } from "@/lib/client-portal-data";
import { formatDateEs } from "@/lib/format";

const STATUS_TONE: Record<string, string> = {
  solicitada: "bg-warning-soft text-warning",
  confirmada: "bg-success-soft text-success",
  realizada: "bg-muted text-muted-foreground",
  cancelada: "bg-danger-soft text-danger",
  no_asistio: "bg-danger-soft text-danger",
};

const STATUS_COPY: Record<string, string> = {
  solicitada: "La clínica recibió tu solicitud y todavía no la confirma.",
  confirmada: "Tu cita está confirmada. Preséntate a la hora indicada.",
  realizada: "Esta visita ya se realizó.",
  cancelada: "Esta cita fue cancelada.",
  no_asistio: "Esta cita quedó marcada como no asistida.",
};

export function PortalCitaDetail({
  cita,
  files,
  care,
  planConsult,
  orphanStudy,
}: {
  cita: CitaRow;
  files: PortalResultFile[];
  care: PublishedConsultCare;
  planConsult: PublishedConsultRef | null;
  orphanStudy: boolean;
}) {
  const exam = cita.exam_label ?? cita.estudio_tipo_name;
  const fromOtherConsult = Boolean(planConsult && planConsult.id !== cita.id);
  const fallbackStudy =
    orphanStudy && exam
      ? { label: exam, statusLabel: CITA_STATUS_LABELS[cita.status] }
      : null;

  return (
    <div className="space-y-5">
      <Link
        href="/portal#citas"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a mis citas
      </Link>

      <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Detalle de la cita</p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight first-letter:uppercase">{formatDateEs(cita.day_label)}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${STATUS_TONE[cita.status] ?? "bg-muted text-muted-foreground"}`}>
            {CITA_STATUS_LABELS[cita.status]}
          </span>
          <p className="text-sm text-muted-foreground text-pretty">{STATUS_COPY[cita.status]}</p>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              Fecha
            </dt>
            <dd className="mt-1 font-medium first-letter:uppercase">{formatDateEs(cita.day_label)}</dd>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <Clock className="size-3.5" aria-hidden="true" />
              Horario
            </dt>
            <dd className="mt-1 font-medium tabular-nums">
              {cita.time_label} a {cita.end_label}
            </dd>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <MapPin className="size-3.5" aria-hidden="true" />
              Lugar
            </dt>
            <dd className="mt-1 font-medium">{CITA_PLACE_LABELS[cita.place]}</dd>
          </div>
          {exam ? (
            <div className="rounded-2xl bg-muted/40 p-4">
              <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                <Stethoscope className="size-3.5" aria-hidden="true" />
                Estudio
              </dt>
              <dd className="mt-1 font-medium">{exam}</dd>
            </div>
          ) : null}
          {cita.medico_name ? (
            <div className="rounded-2xl bg-muted/40 p-4 sm:col-span-2">
              <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Médico</dt>
              <dd className="mt-1 font-medium">{cita.medico_name}</dd>
            </div>
          ) : null}
        </dl>
      </article>

      <section aria-labelledby="cita-plan" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="cita-plan" className="text-xl font-medium tracking-tight">
              {fromOtherConsult && planConsult
                ? `Plan de la consulta del ${formatDateEs(planConsult.dayLabel)}`
                : "Tu plan de esta consulta"}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
              Indicaciones, tratamientos y estudios que tu médico publicó.
            </p>
          </div>
          {fromOtherConsult && planConsult ? (
            <Link
              href={`/portal/citas/${planConsult.id}`}
              className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver consulta
            </Link>
          ) : null}
        </div>
        <ConsultCareRead
          care={care}
          showEmptySections
          currentCitaId={cita.id}
          linkStudies
          fallbackStudy={fallbackStudy}
          emptyIndicaciones={
            orphanStudy
              ? "Esta cita de estudio no está ligada a una consulta con plan publicado."
              : "Tu médico todavía no publicó indicaciones para esta consulta."
          }
          emptyTratamientos={
            orphanStudy
              ? "Esta cita de estudio no está ligada a una consulta con plan publicado."
              : "Tu médico todavía no publicó tratamientos para esta consulta."
          }
        />
      </section>

      <section aria-labelledby="cita-resultados" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 id="cita-resultados" className="text-xl font-medium tracking-tight">
          Tus resultados
        </h2>
        <p className="mt-0.5 mb-4 text-sm text-muted-foreground text-pretty">
          Archivos de esta cita que te pertenecen. Puedes verlos, abrirlos o descargarlos.
        </p>
        <PortalResultFiles files={files} />
      </section>
    </div>
  );
}
