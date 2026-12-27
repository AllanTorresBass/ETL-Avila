import { CITA_PLACE_LABELS } from "@/lib/cita-labels";
import type { PublishedConsultCare } from "@/lib/consult-care-data";
import type { TratamientoItemView, TratamientoOrdenView } from "@/lib/tratamiento-orden-data";

function detailLine(item: TratamientoItemView): string {
  return [item.routeName, item.doseText, item.frequencyText, item.durationText, CITA_PLACE_LABELS[item.place]]
    .filter(Boolean)
    .join(" · ");
}

export function ConsultCareRead({
  care,
  emptyHint = "Todavía no hay un plan publicado en esta consulta.",
}: {
  care: PublishedConsultCare;
  emptyHint?: string;
}) {
  const hasIndicacion = Boolean(care.indicacion);
  const tratamientos = care.tratamientos.flatMap((orden) => orden.items.filter((item) => item.status !== "borrador"));
  const hasEstudios = care.estudios.some((orden) => orden.items.length > 0);
  if (!hasIndicacion && tratamientos.length === 0 && !hasEstudios) {
    return <p className="text-sm text-muted-foreground">{emptyHint}</p>;
  }

  return (
    <div className="space-y-5">
      {care.indicacion ? (
        <section className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
          <h3 className="text-sm font-medium text-foreground">Indicaciones</h3>
          {care.indicacion.body ? <p className="text-sm whitespace-pre-wrap text-foreground">{care.indicacion.body}</p> : null}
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
        </section>
      ) : null}

      {tratamientos.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">Tratamientos</h3>
          <TratamientoReadList ordenes={care.tratamientos} />
        </section>
      ) : null}

      {hasEstudios ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">Estudios</h3>
          <ul className="space-y-3">
            {care.estudios.flatMap((orden) =>
              orden.items.map((item) => (
                <li key={item.id} className="rounded-2xl border border-border bg-card px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-medium text-foreground">{item.studyLabel}</p>
                    <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                      {item.statusLabel}
                    </span>
                  </div>
                  {orden.notes ? <p className="mt-1 text-sm text-muted-foreground">{orden.notes}</p> : null}
                </li>
              )),
            )}
          </ul>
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
