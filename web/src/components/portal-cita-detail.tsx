import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ConsultCareRead } from "@/components/consult-care-read";
import { PortalResultFiles } from "@/components/portal-result-files";
import type { PublishedConsultCare, PublishedConsultRef } from "@/lib/consult-care-data";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, CITA_STATUS_TONES } from "@/lib/cita-labels";
import type { CitaRow } from "@/lib/cita-data";
import type { ClientCitaKind, PortalResultFile } from "@/lib/client-portal-data";
import { formatDateEs } from "@/lib/format";

const STATUS_COPY: Record<string, string> = {
  solicitada: "La clínica recibió tu solicitud y todavía no la confirma.",
  confirmada: "Tu cita está confirmada. Preséntate a la hora indicada.",
  realizada: "Esta visita ya se realizó.",
  cancelada: "Esta cita fue cancelada.",
  no_asistio: "Esta cita quedó marcada como no asistida.",
};

const JUMP_CLASS =
  "inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

function emptyResultCopy(status: CitaRow["status"]): { title: string; hint: string } {
  if (status === "solicitada") {
    return {
      title: "Todavía no hay archivo de resultado",
      hint: "La clínica todavía no confirma esta cita. El resultado aparece aquí después del estudio.",
    };
  }
  if (status === "cancelada" || status === "no_asistio") {
    return {
      title: "Esta cita no tiene un resultado para mostrar",
      hint: "Si la clínica carga un archivo más adelante, lo verás aquí.",
    };
  }
  return {
    title: "Todavía no hay archivo de resultado",
    hint: "Cuando la clínica lo cargue, lo verás aquí.",
  };
}

function ResultsSection({
  files,
  status,
}: {
  files: PortalResultFile[];
  status: CitaRow["status"];
}) {
  const empty = emptyResultCopy(status);
  return (
    <section id="cita-resultados" aria-labelledby="cita-resultados-title" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 id="cita-resultados-title" className="text-xl font-medium tracking-tight">
        Tus resultados
      </h2>
      {files.length > 0 ? (
        <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
          Archivos de esta cita que te pertenecen. Puedes verlos, abrirlos o descargarlos.
        </p>
      ) : null}
      <div className="mt-4">
        <PortalResultFiles files={files} emptyTitle={empty.title} emptyHint={empty.hint} />
      </div>
    </section>
  );
}

export function PortalCitaDetail({
  cita,
  kind,
  files,
  care,
  planConsult,
  orphanStudy,
}: {
  cita: CitaRow;
  kind: ClientCitaKind;
  files: PortalResultFile[];
  care: PublishedConsultCare;
  planConsult: PublishedConsultRef | null;
  orphanStudy: boolean;
}) {
  const exam = cita.exam_label ?? cita.estudio_tipo_name;
  const isStudy = kind === "estudio";
  const fromOtherConsult = Boolean(planConsult && planConsult.id !== cita.id);
  const showResults = isStudy || files.length > 0;
  const title = isStudy ? (exam ?? "Estudio") : (cita.medico_name ?? "Consulta");
  const indicatedBy = isStudy ? (planConsult?.medicoName ?? cita.medico_name) : null;

  return (
    <div className="space-y-5">
      <Link
        href="/portal#citas"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a mis citas
      </Link>

      <article id="cita-identidad" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {isStudy ? "Estudio" : "Consulta"}
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-balance">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground first-letter:uppercase">
          {formatDateEs(cita.day_label)}
          <span className="tabular-nums">
            {" "}
            · {cita.time_label} a {cita.end_label}
          </span>
          {" · "}
          {CITA_PLACE_LABELS[cita.place]}
        </p>
        {indicatedBy ? (
          <p className="mt-1 text-sm text-foreground">Indicado por {indicatedBy}</p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${CITA_STATUS_TONES[cita.status]}`}>
            {CITA_STATUS_LABELS[cita.status]}
          </span>
          <p className="text-sm text-muted-foreground text-pretty">{STATUS_COPY[cita.status]}</p>
        </div>
      </article>

      <nav aria-label="Secciones de esta cita" className="flex flex-wrap gap-2">
        <a href="#cita-identidad" className={JUMP_CLASS}>
          Cita
        </a>
        {showResults ? (
          <a href="#cita-resultados" className={JUMP_CLASS}>
            Resultados
          </a>
        ) : null}
        <a href="#cita-plan" className={JUMP_CLASS}>
          Plan
        </a>
      </nav>

      {isStudy && showResults ? <ResultsSection files={files} status={cita.status} /> : null}

      <section id="cita-plan" aria-labelledby="cita-plan-title" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="cita-plan-title" className="text-xl font-medium tracking-tight">
              {orphanStudy
                ? "Plan de la consulta"
                : fromOtherConsult && planConsult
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
          audience="patient"
          showEmptySections
          currentCitaId={cita.id}
          linkStudies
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
          emptyEstudios={
            orphanStudy
              ? "Esta cita de estudio no está ligada a una consulta con plan publicado."
              : "Tu médico todavía no publicó estudios para esta consulta."
          }
        />
      </section>

      {!isStudy && showResults ? <ResultsSection files={files} status={cita.status} /> : null}
    </div>
  );
}
