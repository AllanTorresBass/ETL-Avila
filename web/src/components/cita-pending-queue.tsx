import Link from "next/link";
import { SectionCard } from "@/components/section-card";
import { groupPendingByPerson, pendingDuplicateIds } from "@/lib/cita-agenda";
import type { PendingOrdenItem } from "@/lib/estudio-orden-data";

export interface CitaPendingQueueProps {
  items: PendingOrdenItem[];
}

function consultLabel(item: PendingOrdenItem): string {
  const when = item.consultTime ? `${item.consultDayLabel} · ${item.consultTime}` : item.consultDayLabel;
  return `consulta ${when}`;
}

export function CitaPendingQueue({ items }: CitaPendingQueueProps) {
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
        className="lg:sticky lg:top-28"
      >
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay estudios por agendar.</p>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.personId} className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">{group.personName}</h3>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-foreground">{item.studyLabel}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.medicoName} · {consultLabel(item)}
                          {item.needsRebook ? " · Reagendar" : ""}
                        </p>
                        {duplicates.has(item.id) ? (
                          <p className="text-xs font-medium text-warning">Posible duplicado</p>
                        ) : null}
                      </div>
                      <Link
                        href={`/citas/nueva?orden_item_id=${item.id}`}
                        className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium text-white"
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
