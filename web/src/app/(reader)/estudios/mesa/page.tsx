import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import { EntityTabs, type EntityTabPanel } from "@/components/entity-tabs";
import { ListFilterBar } from "@/components/list-filter-bar";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS } from "@/lib/cita-labels";
import { hasEstudioDesk } from "@/lib/estudio-desk-access";
import { listDeskCitas, listDeskTiposForUser } from "@/lib/estudio-desk-data";
import { buildListHref, firstParam, hasActiveFilters, normalizeQuery, omitParam, type ActiveChip } from "@/lib/list-params";

export const metadata: Metadata = {
  title: "Mesa de estudios · Ávila GPS",
  description: "Citas y resultados por departamento de estudio.",
};

export const dynamic = "force-dynamic";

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

export default async function EstudioMesaPage({
  searchParams,
}: {
  searchParams: Promise<{ familia?: string; q?: string }>;
}) {
  const user = await requirePermission("estudios.read");
  if (!hasEstudioDesk(user)) redirect("/forbidden");
  const sp = await searchParams;
  const tipos = await listDeskTiposForUser(user);
  if (tipos.length === 0) redirect("/forbidden");

  const requested = firstParam(sp.familia);
  if (requested && !tipos.some((tipo) => tipo.code === requested)) redirect("/forbidden");
  const query = normalizeQuery(sp.q);

  const panels: EntityTabPanel[] = await Promise.all(
    tipos.map(async (tipo) => {
      const rows = await listDeskCitas(user, tipo.code, query);
      const params = { familia: tipo.code, q: query };
      const chips: ActiveChip[] = [];
      if (query) {
        chips.push({
          key: "q",
          label: `Buscar: ${query}`,
          clearHref: buildListHref("/estudios/mesa", omitParam({ familia: tipo.code, q: query }, "q")),
        });
      }
      return {
        id: tipo.code,
        label: tipo.name,
        count: String(rows.length),
        title: tipo.name,
        description: "Citas de este departamento. Abre una para ver el paciente y el resultado.",
        body: (
          <div className="space-y-4">
            <ListFilterBar
              searchValue={firstParam(sp.q)}
              searchPlaceholder="Paciente (mín. 2)"
              searchLabel="Buscar"
              clearHref={hasActiveFilters(params) ? `/estudios/mesa?familia=${tipo.code}` : undefined}
              carry={{ familia: tipo.code }}
              activeChips={chips}
            />
            {rows.length === 0 ? (
              <EmptyState
                title="No hay citas en este departamento"
                hint={
                  can(user.permissions, "citas.read")
                    ? "Agenda una cita de estudio o prueba otro nombre."
                    : "Cuando exista una cita de este estudio, aparecerá aquí."
                }
                action={can(user.permissions, "citas.read") ? { href: "/citas/nueva", label: "Nueva cita" } : undefined}
              />
            ) : (
              <div className="space-y-2">
                {rows.map((row) => (
                  <EntityRow
                    key={row.id}
                    href={`/estudios/mesa/${row.id}`}
                    title={`${row.day_label} · ${row.time_label}–${row.end_label} ${row.person_name}`}
                    badges={[
                      CITA_STATUS_LABELS[row.status],
                      row.file_count > 0 ? "Con resultado" : "Sin resultado",
                    ]}
                    meta={[row.exam_label || "Sin examen específico", CITA_PLACE_LABELS[row.place]].join(" · ")}
                  />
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
      <PageHeader
        eyebrow="Clínica"
        title="Mesa de estudios"
        description="Cada pestaña es un departamento. Abre la cita del paciente para confirmarla y adjuntar el resultado."
        help="Solo ves los departamentos asignados a tu cuenta. Super admin ve todos. El resultado queda también en la ficha de la persona."
      />
      {can(user.permissions, "citas.read") ? (
        <div className="flex justify-end">
          <Link href="/citas/nueva" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
            Nueva cita
          </Link>
        </div>
      ) : null}
      <Suspense fallback={<TabsFallback />}>
        <EntityTabs panels={panels} defaultValue={defaultFamily} paramName="familia" ariaLabel="Departamentos de estudio" />
      </Suspense>
    </div>
  );
}
