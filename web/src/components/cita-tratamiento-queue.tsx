import Link from "next/link";
import { CitaCancelTratamiento } from "@/components/cita-cancel-tratamiento";
import { EmptyState } from "@/components/empty-state";
import { SectionCard } from "@/components/section-card";
import { groupPendingByPerson } from "@/lib/cita-agenda";
import { CITA_PLACE_LABELS } from "@/lib/cita-labels";
import type { PendingTratamientoItem } from "@/lib/tratamiento-orden-data";

export interface CitaTratamientoQueueProps {
  items: PendingTratamientoItem[];
  canManage: boolean;
  returnTo: string;
  moveAction: (formData: FormData) => Promise<void>;
}

function doseLine(item: PendingTratamientoItem): string {
  return [item.doseText, item.frequencyText, item.durationText].filter(Boolean).join(" · ");
}

export function CitaTratamientoQueue({ items, canManage, returnTo, moveAction }: CitaTratamientoQueueProps) {
  const groups = groupPendingByPerson(items);
  const countLabel = items.length === 1 ? "1 tratamiento" : `${items.length} tratamientos`;

  return (
    <div id="tratamientos-por-aplicar">
      <SectionCard
        title="Tratamientos por aplicar"
        description="El médico publicó estos tratamientos. Márcalos en curso, aplicados o cancelados."
        action={
          items.length > 0 ? (
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{countLabel}</span>
          ) : null
        }
      >
        {items.length === 0 ? (
          <EmptyState
            title="No hay tratamientos por aplicar"
            hint="Cuando un médico publique un tratamiento, aparece aquí para marcarlo en curso o aplicado."
          />
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.personId} className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">{group.personName}</h3>
                <ul className="space-y-3">
                  {group.items.map((item) => {
                    const dose = doseLine(item);
                    return (
                      <li key={item.id} className="space-y-3 rounded-2xl border border-border bg-muted/40 px-4 py-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-medium text-foreground">{item.label}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.routeName} · {CITA_PLACE_LABELS[item.place]}
                            </p>
                            {dose ? <p className="text-xs text-foreground">{dose}</p> : null}
                            <p className="text-xs text-muted-foreground">
                              {item.medicoName} · {item.consultDayLabel}
                              {item.consultTime ? ` · ${item.consultTime}` : ""}
                            </p>
                          </div>
                          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                            {item.statusLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/citas/${item.consultCitaId}`}
                            className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand"
                          >
                            Ver consulta
                          </Link>
                          {canManage && item.status === "pendiente" ? (
                            <form action={moveAction}>
                              <input type="hidden" name="item_id" value={item.id} />
                              <input type="hidden" name="consult_cita_id" value={item.consultCitaId} />
                              <input type="hidden" name="status" value="en_curso" />
                              <input type="hidden" name="return_to" value={returnTo} />
                              <button
                                type="submit"
                                className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium text-white"
                              >
                                En curso
                              </button>
                            </form>
                          ) : null}
                          {canManage && item.status === "en_curso" ? (
                            <form action={moveAction}>
                              <input type="hidden" name="item_id" value={item.id} />
                              <input type="hidden" name="consult_cita_id" value={item.consultCitaId} />
                              <input type="hidden" name="status" value="aplicado" />
                              <input type="hidden" name="return_to" value={returnTo} />
                              <button
                                type="submit"
                                className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium text-white"
                              >
                                Aplicado
                              </button>
                            </form>
                          ) : null}
                          {canManage ? (
                            <CitaCancelTratamiento
                              itemId={item.id}
                              consultCitaId={item.consultCitaId}
                              returnTo={returnTo}
                              moveAction={moveAction}
                            />
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
