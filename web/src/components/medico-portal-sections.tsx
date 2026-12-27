"use client";

import { AtencionList } from "@/components/atencion-list";
import { EmptyState } from "@/components/empty-state";
import { EntityTabs, type EntityTabPanel } from "@/components/entity-tabs";
import { KpiCard } from "@/components/kpi-card";
import { MedicoCitasDayPanel } from "@/components/medico-citas-day-panel";
import { MedicoOrdenList } from "@/components/medico-orden-list";
import { MedicoPortalInformeList } from "@/components/medico-portal-informe-list";
import { Pagination, DEFAULT_PAGE_SIZE } from "@/components/pagination";
import { SectionCard } from "@/components/section-card";
import { formatDate } from "@/lib/format-shared";
import type { MedicoPortal } from "@/lib/medico-portal-data";

const n = (v: number) => v.toLocaleString("es-VE");

const SOURCE_LABELS: Record<string, string> = {
  ocr_label: "Etiqueta",
  ocr_title: "Sello",
  review: "Revisión",
};

type TabId = "perfil" | "citas" | "ordenes" | "pacientes" | "informes" | "otras";

function isTabId(value: string | undefined): value is TabId {
  return (
    value === "perfil" ||
    value === "citas" ||
    value === "ordenes" ||
    value === "pacientes" ||
    value === "informes" ||
    value === "otras"
  );
}

export function MedicoPortalSections({
  portal,
  tab,
  listParams,
}: {
  portal: MedicoPortal;
  tab: string;
  listParams: { tab: string; informes?: string; otras?: string };
}) {
  const active = isTabId(tab) ? tab : "perfil";
  const { medico, especialidades, stats, patients, informes, otras, citas, citasHoy, ordenes, ordenesAbiertas, ordenCounts } =
    portal;
  const name = `${medico.title === "dra" ? "Dra." : "Dr."} ${medico.fullName}`;
  const primary = especialidades.find((e) => e.is_primary);

  const facts: [string, string][] = [
    ["MPPS", medico.mpps || "Sin MPPS leído"],
    ["Colegio", medico.colegioNumber || "—"],
    ["RIF", medico.rif || "—"],
    ["Teléfono", medico.phone || "—"],
    ["Consultorio", medico.consultorioAddress || "—"],
    ["Horario", medico.scheduleText || "—"],
    ["Título", [medico.degree, medico.degreeUniversity].filter(Boolean).join(" · ") || "—"],
    ["Primera atención", stats.firstSeen ? formatDate(stats.firstSeen) : "—"],
    ["Última atención", stats.lastSeen ? formatDate(stats.lastSeen) : "—"],
  ];

  const panels: EntityTabPanel[] = [
    {
      id: "perfil",
      label: "Perfil",
      title: "Perfil",
      body: (
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Mi ficha" description="Datos de tu perfil en Ávila GPS.">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs tracking-wider text-muted-foreground uppercase">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>
          <SectionCard title="Especialidades" description="Especialidades vinculadas a tus sellos e informes.">
            {especialidades.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningún sello nombra una especialidad todavía.</p>
            ) : (
              <ul className="space-y-2">
                {especialidades.map((e) => (
                  <li
                    key={e.code}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-muted/60 px-4 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{e.name_es}</span>
                      {e.is_primary ? (
                        <span className="rounded-full bg-hero px-2 py-0.5 text-[11px] font-medium text-white">Principal</span>
                      ) : null}
                      <span className="text-xs text-muted-foreground">
                        {e.parent_name ? `${e.parent_name} · ` : ""}
                        {e.area_name}
                      </span>
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {SOURCE_LABELS[e.source] || e.source} · {n(e.evidence_count)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      ),
    },
    {
      id: "citas",
      label: "Citas",
      count: citasHoy > 0 ? n(citasHoy) : undefined,
      title: "Citas",
      body: (
        <MedicoCitasDayPanel
          window={citas.window}
          rows={citas.rows}
          counts={citas.counts}
          basePath="/medico"
          tabId="citas"
          preserveParams={listParams}
          rowHref={(citaId) => `/medico/citas/${citaId}`}
          orderCounts={ordenCounts}
          emptyHint="Cuando recepción te asigne una cita aparecerá aquí."
        />
      ),
    },
    {
      id: "ordenes",
      label: "Órdenes",
      count: ordenesAbiertas > 0 ? n(ordenesAbiertas) : undefined,
      title: "Órdenes",
      body: (
        <SectionCard title="Estudios que pediste" description="Recepción agenda cada cita. Cuando el servicio carga el resultado, lo ves aquí.">
          <MedicoOrdenList ordenes={ordenes} />
        </SectionCard>
      ),
    },
    {
      id: "pacientes",
      label: "Pacientes",
      count: n(stats.pacientes),
      title: "Pacientes",
      body: (
        <SectionCard title="Mis pacientes" description="Personas con al menos una atención tuya.">
          {patients.length === 0 ? (
            <EmptyState title="Sin pacientes vinculados" hint="Todavía no hay personas resueltas en tus atenciones." />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {patients.map((p) => (
                <li
                  key={`${p.personId}-${p.especialidad || ""}`}
                  className="rounded-2xl border border-border bg-muted/60 px-4 py-3 text-sm"
                >
                  <p className="font-medium text-foreground">{p.fullName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[p.especialidad, p.lastSeen ? `Última ${formatDate(p.lastSeen)}` : null]
                      .filter(Boolean)
                      .join(" · ") || "Sin detalle"}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground">{n(p.atenciones)} atenciones</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      ),
    },
    {
      id: "informes",
      label: "Informes",
      count: n(informes.total),
      title: "Informes médicos",
      body: (
        <SectionCard title="Mis informes" description="Informes firmados por ti.">
          <div id="informes">
            <MedicoPortalInformeList rows={informes.rows} />
            <Pagination
              page={informes.page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={informes.total}
              shown={informes.rows.length}
              basePath="/medico"
              searchParams={listParams}
              pageParam="informes"
              hash="informes"
            />
          </div>
        </SectionCard>
      ),
    },
    {
      id: "otras",
      label: "Otras",
      count: n(otras.total),
      title: "Otras atenciones",
      body: (
        <SectionCard title="Otras atenciones" description="Órdenes, laboratorios e imágenes vinculadas a ti.">
          <div id="otras">
            <AtencionList
              rows={otras.rows}
              hide={["medico", "persona", "factura"]}
              emptyTitle="Sin otras atenciones"
              emptyHint="No tienes órdenes, laboratorios ni imágenes vinculadas."
            />
            <Pagination
              page={otras.page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={otras.total}
              shown={otras.rows.length}
              basePath="/medico"
              searchParams={listParams}
              pageParam="otras"
              hash="otras"
            />
          </div>
        </SectionCard>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-border bg-card p-5 sm:p-8">
        <p className="text-xs font-medium tracking-wider text-info uppercase">
          {primary ? `${primary.area_name} · ${primary.name_es}` : "Médico"}
        </p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-balance sm:text-4xl">{name}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {medico.mpps ? (
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">MPPS {medico.mpps}</span>
          ) : (
            <span className="rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning">Sin MPPS</span>
          )}
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard featured label="Atenciones" value={n(stats.atenciones)} />
        <KpiCard label="Pacientes" value={n(stats.pacientes)} />
        <KpiCard label="Facturas" value={n(stats.facturas)} />
      </div>

      <EntityTabs ariaLabel="Secciones de tu portal" defaultValue={active} variant="line" panels={panels} />
    </div>
  );
}
