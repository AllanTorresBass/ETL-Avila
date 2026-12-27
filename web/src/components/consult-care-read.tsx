import Link from "next/link";
import { CITA_PLACE_LABELS } from "@/lib/cita-labels";
import type { PublishedConsultCare } from "@/lib/consult-care-data";
import type { OrdenItemView } from "@/lib/estudio-orden-data";
import type { TratamientoItemView, TratamientoOrdenView } from "@/lib/tratamiento-orden-data";

function detailLine(item: TratamientoItemView): string {
  return [item.routeName, item.doseText, item.frequencyText, item.durationText, CITA_PLACE_LABELS[item.place]]
    .filter(Boolean)
    .join(" · ");
}

function EstudioCard({
  item,
  notes,
  currentCitaId,
  linkStudies,
}: {
  item: OrdenItemView;
  notes: string | null;
  currentCitaId?: string | null;
  linkStudies?: boolean;
}) {
  const isCurrent = Boolean(currentCitaId && item.citaId === currentCitaId);
  const className = `block rounded-2xl border px-4 py-3 ${
    isCurrent ? "border-brand bg-brand/5" : "border-border bg-card"
  }`;
  const body = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-medium text-foreground">{item.studyLabel}</p>
        <div className="flex flex-wrap items-center gap-2">
          {isCurrent ? (
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">Esta cita</span>
          ) : null}
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{item.statusLabel}</span>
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

export function ConsultCareRead({
  care,
  emptyHint = "Todavía no hay un plan publicado en esta consulta.",
  showEmptySections = false,
  currentCitaId = null,
  linkStudies = false,
  fallbackStudy = null,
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
  emptyIndicaciones?: string;
  emptyTratamientos?: string;
  emptyEstudios?: string;
}) {
  const hasIndicacion = Boolean(care.indicacion);
  const tratamientos = care.tratamientos.flatMap((orden) => orden.items.filter((item) => item.status !== "borrador"));
  const estudioItems = care.estudios.flatMap((orden) => orden.items.map((item) => ({ item, notes: orden.notes })));
  const hasEstudios = estudioItems.length > 0 || Boolean(fallbackStudy);
  if (!showEmptySections && !hasIndicacion && tratamientos.length === 0 && !hasEstudios) {
    return <p className="text-sm text-muted-foreground">{emptyHint}</p>;
  }

  return (
    <div className="space-y-5">
      {hasIndicacion || showEmptySections ? (
        <section className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
          <h3 className="text-sm font-medium text-foreground">Indicaciones</h3>
          {care.indicacion ? (
            <>
              {care.indicacion.body ? (
                <p className="text-sm whitespace-pre-wrap text-foreground">{care.indicacion.body}</p>
              ) : null}
              {care.indicacion.warningSigns ? (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Signos de alarma. </span>
                  {care.indicacion.warningSigns}
                </p>
              ) : null}
              {care.indicacion.followUp ? (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Seguimiento. </span>
                  {care.indicacion.followUp}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{emptyIndicaciones}</p>
          )}
        </section>
      ) : null}

      {tratamientos.length > 0 || showEmptySections ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">Tratamientos</h3>
          {tratamientos.length > 0 ? (
            <TratamientoReadList ordenes={care.tratamientos} />
          ) : (
            <p className="text-sm text-muted-foreground">{emptyTratamientos}</p>
          )}
        </section>
      ) : null}

      {hasEstudios || showEmptySections ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">Estudios</h3>
          {estudioItems.length > 0 ? (
            <ul className="space-y-3">
              {estudioItems.map(({ item, notes }) => (
                <li key={item.id}>
                  <EstudioCard item={item} notes={notes} currentCitaId={currentCitaId} linkStudies={linkStudies} />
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

export function TratamientoReadList({ ordenes }: { ordenes: TratamientoOrdenView[] }) {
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
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{item.statusLabel}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{detailLine(item)}</p>
          {item.notes ? <p className="mt-1 text-sm text-muted-foreground">{item.notes}</p> : null}
          {notes ? <p className="mt-1 text-sm text-muted-foreground">{notes}</p> : null}
          {staff ? <p className="mt-1 text-xs font-medium text-muted-foreground">Publicado por personal · {staff}</p> : null}
        </li>
      ))}
    </ul>
  );
}
