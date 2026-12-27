import { MedicoResultFiles } from "@/components/medico-result-files";
import type { OrdenView } from "@/lib/estudio-orden-data";

export function MedicoOrdenList({
  ordenes,
  showPatient = true,
  emptyHint = "Todavía no hay estudios pedidos. Ábrelos desde una consulta confirmada.",
}: {
  ordenes: OrdenView[];
  showPatient?: boolean;
  emptyHint?: string;
}) {
  if (ordenes.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyHint}</p>;
  }

  const groups = new Map<string, { title: string; ordenes: OrdenView[] }>();
  for (const orden of ordenes) {
    const key = `${orden.personId}:${orden.consultCitaId}`;
    const title = showPatient
      ? `${orden.personName} · ${orden.consultDayLabel}`
      : `Consulta del ${orden.consultDayLabel}`;
    const group = groups.get(key) ?? { title, ordenes: [] };
    group.ordenes.push(orden);
    groups.set(key, group);
  }

  return (
    <div className="space-y-6">
      {[...groups.values()].map((group) => (
        <section key={group.title} className="space-y-3">
          <h3 className="text-sm font-medium text-foreground">{group.title}</h3>
          {group.ordenes.map((orden) => (
            <article key={orden.id} className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
              {orden.status === "borrador" ? (
                <p className="text-xs font-medium text-warning">Borrador · todavía no lo ve recepción</p>
              ) : null}
              {orden.createdByStaffName ? (
                <p className="text-xs font-medium text-muted-foreground">
                  Pedido por personal · {orden.createdByStaffName}
                </p>
              ) : null}
              {orden.notes ? <p className="text-sm text-muted-foreground">{orden.notes}</p> : null}
              <ul className="space-y-3">
                {orden.items.map((item) => (
                  <li key={item.id} className="rounded-2xl border border-border bg-card px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-medium text-foreground">{item.studyLabel}</p>
                      <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                        {item.statusLabel}
                      </span>
                    </div>
                    <MedicoResultFiles files={item.files} />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
