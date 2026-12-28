import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { SectionCard } from "@/components/section-card";
import { groupPendingByPerson, pendingDuplicateIds } from "@/lib/cita-agenda";
import type { PendingOrdenItem } from "@/lib/estudio-orden-data";

export interface CitaPendingQueueProps {
  items: PendingOrdenItem[];
  day?: string;
}

function consultLabel(item: PendingOrdenItem): string {
  const when = item.consultTime ? `${item.consultDayLabel} · ${item.consultTime}` : item.consultDayLabel;
  return `consulta ${when}`;
}

export function CitaPendingQueue({ items, day }: CitaPendingQueueProps) {
  const duplicates = pendingDuplicateIds(items);
  const groups = groupPendingByPerson(items);
  const countLabel = items.length === 1 ? "1 estudio" : `${items.length} estudios`;

  return (
    <div id="ordenes-por-agendar">
      <SectionCard
        title="Órdenes por agendar"
        description="El médico pidió estos estudios. Agenda cada uno con el día, la hora y el lugar."
        action={
          items.length > 0 ? (
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">{countLabel}</span>
          ) : null
        }
      >
        {items.length === 0 ? (
          <EmptyState
            title="No hay estudios por agendar"
            hint="Cuando un médico pida un estudio, aparece aquí para darle día, hora y lugar."
          />
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.personId} className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">{group.personName}</h3>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="space-y-3 rounded-2xl border border-border bg-muted/40 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-foreground">{item.studyLabel}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.medicoName} · {consultLabel(item)}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.needsRebook ? (
                            <span className="rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning">
                              Reagendar
                            </span>
                          ) : null}
                          {duplicates.has(item.id) ? (
                            <span className="rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning">
                              Posible duplicado
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <Link
                        href={
                          day
                            ? `/citas/nueva?orden_item_id=${item.id}&dia=${day}`
                            : `/citas/nueva?orden_item_id=${item.id}`
                        }
                        className="btn-green-gradient inline-flex min-h-11 w-full items-center justify-center rounded-full px-4 text-xs font-medium text-white sm:w-auto"
                      >
                        Agendar
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
