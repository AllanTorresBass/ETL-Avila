import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import { EntityTabs, type EntityTabPanel } from "@/components/entity-tabs";
import { KpiCard } from "@/components/kpi-card";
import { ListFilterBar } from "@/components/list-filter-bar";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, CITA_STATUS_TONES } from "@/lib/cita-labels";
import { hasEstudioDesk } from "@/lib/estudio-desk-access";
import { listDeskCitas, listDeskTiposForUser, type DeskCitaRow } from "@/lib/estudio-desk-data";
import { formatDateEs } from "@/lib/format";
import { buildListHref, firstParam, hasActiveFilters, normalizeQuery, omitParam, type ActiveChip } from "@/lib/list-params";
import { isMesaVista, mesaMatchesVista, mesaNeedsAttention, type MesaVista } from "@/lib/mesa-desk";

export const metadata: Metadata = {
  title: "Panel de estudios · Ávila GPS",
  description: "Citas y resultados por departamento de estudio.",
};

export const dynamic = "force-dynamic";

const VISTA_LABELS: Record<MesaVista, string> = {
  todas: "Todas",
  atencion: "Necesitan atención",
  resultado: "Con resultado",
  cerradas: "Cerradas",
};

function TabsFallback() {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-hidden="true">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-32 rounded-full" />
        ))}
      </div>
      <Skeleton className="mt-5 h-24 rounded-2xl" />
    </div>
  );
}

function MesaCitaRow({ row }: { row: DeskCitaRow }) {
  return (
    <EntityRow
      href={`/estudios/mesa/${row.id}`}
      title={row.person_name}
      leading={
        <span className="flex min-w-16 flex-col rounded-2xl bg-muted/70 px-3 py-2 text-center">
          <span className="text-sm font-semibold tabular-nums text-foreground">{row.time_label}</span>
          <span className="text-[11px] text-muted-foreground">{row.end_label}</span>
        </span>
      }
      badges={[
        { label: CITA_STATUS_LABELS[row.status], className: CITA_STATUS_TONES[row.status] },
        {
          label: row.file_count > 0 ? "Con resultado" : "Sin resultado",
          className: row.file_count > 0 ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
        },
      ]}
      meta={[formatDateEs(row.day_label), row.exam_label || "Sin examen específico", CITA_PLACE_LABELS[row.place]].join(" · ")}
      trailing="Abrir"
    />
  );
}

function groupRows(rows: DeskCitaRow[]): { id: string; title: string; hint: string; rows: DeskCitaRow[] }[] {
  const attention = rows.filter((row) => mesaNeedsAttention(row));
  const ready = rows.filter((row) => mesaMatchesVista(row, "resultado"));
  const closed = rows.filter((row) => mesaMatchesVista(row, "cerradas"));
  return [
    { id: "atencion", title: "Necesitan atención", hint: "Confirma la cita o adjunta el resultado.", rows: attention },
    { id: "resultado", title: "Listas para cerrar", hint: "Ya tienen archivo. Márcalas realizadas cuando termine el estudio.", rows: ready },
    { id: "cerradas", title: "Cerradas", hint: "Realizadas, canceladas o sin asistencia.", rows: closed },
  ].filter((group) => group.rows.length > 0);
}

export default async function EstudioMesaPage({
  searchParams,
}: {
  searchParams: Promise<{ familia?: string; q?: string; vista?: string }>;
}) {
  const user = await requirePermission("estudios.read");
  if (!hasEstudioDesk(user)) redirect("/forbidden");
  const sp = await searchParams;
  const tipos = await listDeskTiposForUser(user);
  if (tipos.length === 0) redirect("/forbidden");

  const requested = firstParam(sp.familia);
  if (requested && !tipos.some((tipo) => tipo.code === requested)) redirect("/forbidden");
  const query = normalizeQuery(sp.q);
  const vistaRaw = firstParam(sp.vista);
  const vista: MesaVista = isMesaVista(vistaRaw) ? vistaRaw : "todas";

  const panels: EntityTabPanel[] = await Promise.all(
    tipos.map(async (tipo) => {
      const allRows = await listDeskCitas(user, tipo.code, query);
      const rows = allRows.filter((row) => mesaMatchesVista(row, vista));
      const params = { familia: tipo.code, q: query, vista: vista === "todas" ? "" : vista };
      const chips: ActiveChip[] = [];
      if (query) {
        chips.push({
          key: "q",
          label: `Buscar: ${query}`,
          clearHref: buildListHref("/estudios/mesa", omitParam({ familia: tipo.code, q: query, vista: vista === "todas" ? "" : vista }, "q")),
        });
      }
      if (vista !== "todas") {
        chips.push({
          key: "vista",
          label: VISTA_LABELS[vista],
          clearHref: buildListHref("/estudios/mesa", { familia: tipo.code, q: query }),
        });
      }
      const attentionCount = allRows.filter((row) => mesaNeedsAttention(row)).length;
      const resultCount = allRows.filter((row) => mesaMatchesVista(row, "resultado")).length;
      const closedCount = allRows.filter((row) => mesaMatchesVista(row, "cerradas")).length;
      const groups = vista === "todas" ? groupRows(rows) : [{ id: vista, title: VISTA_LABELS[vista], hint: "", rows }];

      return {
        id: tipo.code,
        label: tipo.name,
        count: String(allRows.length),
        title: tipo.name,
        description: "Abre la cita del paciente para confirmarla, adjuntar el resultado o cerrarla.",
        body: (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">{tipo.name}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Abre la cita del paciente para confirmarla, adjuntar el resultado o cerrarla.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <KpiCard
                label="Necesitan atención"
                value={String(attentionCount)}
                hint="Por confirmar o sin archivo"
                href={buildListHref("/estudios/mesa", { familia: tipo.code, q: query, vista: "atencion" })}
                active={vista === "atencion"}
              />
              <KpiCard
                label="Con resultado"
                value={String(resultCount)}
                hint="Abiertas y con archivo"
                href={buildListHref("/estudios/mesa", { familia: tipo.code, q: query, vista: "resultado" })}
                active={vista === "resultado"}
              />
              <KpiCard
                label="Cerradas"
                value={String(closedCount)}
                hint="Ya no siguen abiertas"
                href={buildListHref("/estudios/mesa", { familia: tipo.code, q: query, vista: "cerradas" })}
                active={vista === "cerradas"}
              />
            </div>
            <ListFilterBar
              searchValue={firstParam(sp.q)}
              searchPlaceholder="Nombre del paciente"
              searchLabel="Buscar"
              clearHref={hasActiveFilters(params, ["page", "familia"]) ? `/estudios/mesa?familia=${tipo.code}` : undefined}
              carry={{ familia: tipo.code, ...(vista === "todas" ? {} : { vista }) }}
              activeChips={chips}
            />
            {allRows.length === 0 ? (
              <EmptyState
                title="No hay citas en este departamento"
                hint={
                  can(user.permissions, "citas.read")
                    ? "Agenda una cita de estudio o prueba otro nombre."
                    : "Cuando exista una cita de este estudio, aparecerá aquí."
                }
                action={can(user.permissions, "citas.read") ? { href: "/citas/nueva", label: "Nueva cita" } : undefined}
              />
            ) : rows.length === 0 ? (
              <EmptyState
                title="No hay citas en esta vista"
                hint="Prueba otra tarjeta de arriba o borra la búsqueda."
                action={{ href: `/estudios/mesa?familia=${tipo.code}`, label: "Ver todas" }}
              />
            ) : (
              <div className="space-y-6">
                {groups.map((group) => (
                  <section key={group.id} className="space-y-2" aria-labelledby={`${tipo.code}-${group.id}`}>
                    {vista === "todas" ? (
                      <div>
                        <h3 id={`${tipo.code}-${group.id}`} className="text-sm font-semibold text-foreground">
                          {group.title}
                          <span className="ml-2 text-xs font-medium text-muted-foreground">{group.rows.length}</span>
                        </h3>
                        {group.hint ? <p className="text-xs text-muted-foreground">{group.hint}</p> : null}
                      </div>
                    ) : (
                      <h3 id={`${tipo.code}-${group.id}`} className="sr-only">
                        {group.title}
                      </h3>
                    )}
                    <div className="space-y-2">
                      {group.rows.map((row) => (
                        <MesaCitaRow key={row.id} row={row} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        ),
      };
    }),
  );

  const defaultFamily = tipos.some((tipo) => tipo.code === requested) ? requested : tipos[0].code;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          eyebrow="Clínica"
          title="Panel de estudios"
          description="Elige el departamento, abre la cita y sigue el siguiente paso: confirmar, adjuntar el resultado o cerrar."
          help="Solo ves los departamentos asignados a tu cuenta. Super admin ve todos. Las tarjetas de arriba filtran lo que todavía necesita trabajo."
        />
        {can(user.permissions, "citas.read") ? (
          <Link href="/citas/nueva" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
            Nueva cita
          </Link>
        ) : null}
      </div>
      <Suspense fallback={<TabsFallback />}>
        <EntityTabs
          panels={panels}
          defaultValue={defaultFamily}
          paramName="familia"
          ariaLabel="Departamentos de estudio"
          variant="line"
        />
      </Suspense>
    </div>
  );
}
