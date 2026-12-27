import Link from "next/link";
import { SectionCard } from "@/components/section-card";
import { CITA_PLACE_LABELS } from "@/lib/cita-labels";
import type { PendingTratamientoItem } from "@/lib/tratamiento-orden-data";

export function CitaTratamientoQueue({
  items,
  canManage,
  moveAction,
}: {
  items: PendingTratamientoItem[];
  canManage: boolean;
  moveAction: (formData: FormData) => Promise<void>;
}) {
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
          <p className="text-sm text-muted-foreground">No hay tratamientos por aplicar.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="space-y-3 rounded-2xl border border-border bg-muted/40 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.personName} · {item.routeName} · {CITA_PLACE_LABELS[item.place]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.medicoName} · {item.consultDayLabel}
                      {item.consultTime ? ` · ${item.consultTime}` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{item.statusLabel}</span>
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
                      <button type="submit" className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium text-white">
                        En curso
                      </button>
                    </form>
                  ) : null}
                  {canManage && item.status === "en_curso" ? (
                    <form action={moveAction}>
                      <input type="hidden" name="item_id" value={item.id} />
                      <input type="hidden" name="consult_cita_id" value={item.consultCitaId} />
                      <input type="hidden" name="status" value="aplicado" />
                      <button type="submit" className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium text-white">
                        Aplicado
                      </button>
                    </form>
                  ) : null}
                  {canManage ? (
                    <form action={moveAction}>
                      <input type="hidden" name="item_id" value={item.id} />
                      <input type="hidden" name="consult_cita_id" value={item.consultCitaId} />
                      <input type="hidden" name="status" value="cancelada" />
                      <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand">
                        Cancelar
                      </button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
