import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { CITA_PLACE_LABELS } from "@/lib/cita-labels";
import type { PublishedConsultCare } from "@/lib/consult-care-data";
import type { OrdenItemView } from "@/lib/estudio-orden-data";
import type { TratamientoItemStatus, TratamientoItemView, TratamientoOrdenView } from "@/lib/tratamiento-orden-data";

type CareAudience = "staff" | "patient";

const PATIENT_TRATAMIENTO_STATUS: Record<TratamientoItemStatus, string> = {
  borrador: "Borrador",
  pendiente: "Por realizar",
  en_curso: "En curso",
  aplicado: "Aplicado",
  cancelada: "Cancelada",
};

function detailLine(item: TratamientoItemView): string {
  return [item.routeName, item.doseText, item.frequencyText, item.durationText, CITA_PLACE_LABELS[item.place]]
    .filter(Boolean)
    .join(" · ");
}

function portalStudyLabel(item: OrdenItemView): string {
  const exam = item.examLabel?.trim() ?? "";
  const tipo = item.estudioTipoName.trim();
  if (!exam) return tipo;
  if (exam.toLocaleLowerCase("es").includes(tipo.toLocaleLowerCase("es"))) return exam;
  return `${tipo} · ${exam}`;
}

function patientStudyStatus(item: OrdenItemView, isCurrent: boolean): string {
  if (item.files.length > 0) return "Con resultado";
  if (item.status === "cancelada" || item.citaStatus === "cancelada") return "Cancelada";
  if (item.citaStatus === "realizada") return "Realizada";
  if (item.citaStatus === "no_asistio") return "No asistió";
  if (item.citaStatus === "solicitada") return "Solicitada";
  if (item.citaStatus === "confirmada") {
    return !isCurrent && item.slotLabel ? `Confirmada · ${item.slotLabel}` : "Confirmada";
  }
  if (item.status === "agendada") {
    return !isCurrent && item.slotLabel ? `En agenda · ${item.slotLabel}` : "En agenda";
  }
  return "Pendiente de agenda";
}

function EstudioCard({
  item,
  notes,
  currentCitaId,
  linkStudies,
  audience,
}: {
  item: OrdenItemView;
  notes: string | null;
  currentCitaId?: string | null;
  linkStudies?: boolean;
  audience: CareAudience;
}) {
  const isCurrent = Boolean(currentCitaId && item.citaId === currentCitaId);
  const className = `block rounded-2xl border px-4 py-3 ${
    isCurrent ? "border-brand bg-brand/5" : "border-border bg-card"
  }`;
  const label = audience === "patient" ? portalStudyLabel(item) : item.studyLabel;
  const statusLabel = audience === "patient" ? patientStudyStatus(item, isCurrent) : item.statusLabel;
  const body = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-medium text-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          {isCurrent ? (
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">Esta cita</span>
          ) : null}
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{statusLabel}</span>
        </div>
      </div>
      {notes ? <p className="mt-1 text-sm text-muted-foreground">{notes}</p> : null}
    </>
  );

  if (linkStudies && item.citaId && !isCurrent) {
    return (
      <Link
        href={`/portal/citas/${item.citaId}`}
        className={`${className} outline-none hover:border-ring/50 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring`}
      >
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
}

function IndicacionRead({
  care,
  emptyIndicaciones,
  audience,
}: {
  care: PublishedConsultCare;
  emptyIndicaciones: string;
  audience: CareAudience;
}) {
  if (!care.indicacion) {
    return <p className="text-sm text-muted-foreground">{emptyIndicaciones}</p>;
  }

  return (
    <>
      {care.indicacion.body ? (
        <p className="text-sm whitespace-pre-wrap text-foreground">{care.indicacion.body}</p>
      ) : null}
      {care.indicacion.warningSigns ? (
        audience === "patient" ? (
          <div className="rounded-2xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning">
            <p className="flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              Signos de alarma
            </p>
            <p className="mt-1 text-pretty">{care.indicacion.warningSigns}</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Signos de alarma. </span>
            {care.indicacion.warningSigns}
          </p>
        )
      ) : null}
      {care.indicacion.followUp ? (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Seguimiento. </span>
          {care.indicacion.followUp}
        </p>
      ) : null}
    </>
  );
}

export function ConsultCareRead({
  care,
  emptyHint = "Todavía no hay un plan publicado en esta consulta.",
  showEmptySections = false,
  currentCitaId = null,
  linkStudies = false,
  fallbackStudy = null,
  audience = "staff",
  emptyIndicaciones = "Tu médico todavía no publicó indicaciones para esta consulta.",
  emptyTratamientos = "Tu médico todavía no publicó tratamientos para esta consulta.",
  emptyEstudios = "Tu médico todavía no publicó estudios para esta consulta.",
}: {
  care: PublishedConsultCare;
  emptyHint?: string;
  showEmptySections?: boolean;
  currentCitaId?: string | null;
  linkStudies?: boolean;
  fallbackStudy?: { label: string; statusLabel: string } | null;
  audience?: CareAudience;
  emptyIndicaciones?: string;
  emptyTratamientos?: string;
  emptyEstudios?: string;
}) {
  const hasIndicacion = Boolean(care.indicacion);
  const tratamientos = care.tratamientos.flatMap((orden) => orden.items.filter((item) => item.status !== "borrador"));
  const estudioItems = care.estudios.flatMap((orden) => orden.items.map((item) => ({ item, notes: orden.notes })));
  const hasEstudios = estudioItems.length > 0 || Boolean(fallbackStudy);
  const sectionClass =
    audience === "patient" ? "space-y-3 rounded-2xl border border-border bg-muted/40 p-4" : "space-y-3";
  if (!showEmptySections && !hasIndicacion && tratamientos.length === 0 && !hasEstudios) {
    return <p className="text-sm text-muted-foreground">{emptyHint}</p>;
  }

  return (
    <div className="space-y-5">
      {hasIndicacion || showEmptySections ? (
        <section className={audience === "patient" ? sectionClass : "space-y-3 rounded-2xl border border-border bg-muted/40 p-4"}>
          <h3 className="text-sm font-medium text-foreground">Indicaciones</h3>
          <IndicacionRead care={care} emptyIndicaciones={emptyIndicaciones} audience={audience} />
        </section>
      ) : null}

      {tratamientos.length > 0 || showEmptySections ? (
        <section className={sectionClass}>
          <h3 className="text-sm font-medium text-foreground">Tratamientos</h3>
          {tratamientos.length > 0 ? (
            <TratamientoReadList ordenes={care.tratamientos} audience={audience} />
          ) : (
            <p className="text-sm text-muted-foreground">{emptyTratamientos}</p>
          )}
        </section>
      ) : null}

      {hasEstudios || showEmptySections ? (
        <section className={sectionClass}>
          <h3 className="text-sm font-medium text-foreground">Estudios</h3>
          {estudioItems.length > 0 ? (
            <ul className="space-y-3">
              {estudioItems.map(({ item, notes }) => (
                <li key={item.id}>
                  <EstudioCard
                    item={item}
                    notes={notes}
                    currentCitaId={currentCitaId}
                    linkStudies={linkStudies}
                    audience={audience}
                  />
                </li>
              ))}
            </ul>
          ) : fallbackStudy ? (
            <div className="rounded-2xl border border-brand bg-brand/5 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-medium text-foreground">{fallbackStudy.label}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">Esta cita</span>
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                    {fallbackStudy.statusLabel}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{emptyEstudios}</p>
          )}
        </section>
      ) : null}
    </div>
  );
}

export function TratamientoReadList({
  ordenes,
  audience = "staff",
}: {
  ordenes: TratamientoOrdenView[];
  audience?: CareAudience;
}) {
  const items = ordenes.flatMap((orden) =>
    orden.items
      .filter((item) => item.status !== "borrador")
      .map((item) => ({ item, staff: orden.createdByStaffName, notes: orden.notes })),
  );
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay tratamientos publicados.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map(({ item, staff, notes }) => (
        <li key={item.id} className="rounded-2xl border border-border bg-card px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="font-medium text-foreground">{item.label}</p>
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              {audience === "patient" ? PATIENT_TRATAMIENTO_STATUS[item.status] : item.statusLabel}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{detailLine(item)}</p>
          {item.notes ? <p className="mt-1 text-sm text-muted-foreground">{item.notes}</p> : null}
          {notes ? <p className="mt-1 text-sm text-muted-foreground">{notes}</p> : null}
          {audience === "staff" && staff ? (
            <p className="mt-1 text-xs font-medium text-muted-foreground">Publicado por personal · {staff}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
