import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AtencionList } from "@/components/atencion-list";
import { MedicoAccessCard } from "@/components/medico-access-card";
import { MedicoInformeList } from "@/components/medico-informe-list";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import { EntityTabs, type EntityTabPanel } from "@/components/entity-tabs";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { DEFAULT_PAGE_SIZE, Pagination, parsePage } from "@/components/pagination";
import { SectionCard } from "@/components/section-card";
import { MedicoCitasDayPanel } from "@/components/medico-citas-day-panel";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import {
  listCitasForMedicoDay,
  listCitasForMedicoWindow,
  parseCitaDateWindow,
  todayInCaracas,
  type CitaDateWindow,
  type CitaRow,
  type DayCounts,
} from "@/lib/cita-data";
import { formatDate } from "@/lib/format";
import {
  getMedicoDetail,
  getMedicoPageTitle,
  queryMedicoAtenciones,
  type AtencionRow,
  type MedicoEspecialidadRow,
  type MedicoPatientRow,
} from "@/lib/medico-data";

export const dynamic = "force-dynamic";

const n = (v: number) => v.toLocaleString("es-VE");

function showCedula(value: string | null | undefined) {
  if (!value) return "—";
  const match = value.match(/^([ve])(\d{6,9})$/i);
  if (!match) return value;
  return `${match[1].toUpperCase()}-${match[2]}`;
}

const SOURCE_LABELS: Record<string, string> = {
  ocr_label: "Etiqueta",
  ocr_title: "Sello",
  review: "Revisión",
};

type MedicoTabId = "perfil" | "citas" | "pacientes" | "informes" | "otras";

function isMedicoTabId(value: string | undefined): value is MedicoTabId {
  return (
    value === "perfil" ||
    value === "citas" ||
    value === "pacientes" ||
    value === "informes" ||
    value === "otras"
  );
}

/** Explicit `?tab=` wins. A paged list deep link opens that list. */
function resolveMedicoTab(sp: { tab?: string; informes?: string; otras?: string }): MedicoTabId {
  if (isMedicoTabId(sp.tab)) return sp.tab;
  if (parsePage(sp.informes) > 1) return "informes";
  if (parsePage(sp.otras) > 1) return "otras";
  return "perfil";
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const title = await getMedicoPageTitle(id);
  return { title: title ? `${title} · Médicos · Ávila GPS` : "Médico · Ávila GPS" };
}

export default async function MedicoDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    informes?: string;
    otras?: string;
    dia?: string;
    desde?: string;
    hasta?: string;
    error?: string;
  }>;
}) {
  const user = await requirePermission("medicos.read");
  const { id } = await params;
  const sp = await searchParams;
  const impersonationErrors: Record<string, string> = {
    impersonar: "No puedes entrar como este médico.",
    sin_acceso: "Crea el acceso al portal antes de entrar como este médico.",
    inactiva: "Reactiva el acceso antes de entrar como este médico.",
  };
  const impersonationError = sp.error ? impersonationErrors[sp.error] : null;
  const detail = await getMedicoDetail(id, { includeAtenciones: false });
  if (!detail) notFound();
  if (detail.medico.merged_into) redirect(`/medicos/${detail.medico.merged_into}`);

  const tab = resolveMedicoTab(sp);
  const citaWindow = parseCitaDateWindow({ dia: sp.dia, desde: sp.desde, hasta: sp.hasta });
  const today = todayInCaracas();
  const [informes, otras, citas, citasHoy] = await Promise.all([
    queryMedicoAtenciones(id, "informe", parsePage(sp.informes), DEFAULT_PAGE_SIZE),
    queryMedicoAtenciones(id, "other", parsePage(sp.otras), DEFAULT_PAGE_SIZE),
    tab === "citas"
      ? listCitasForMedicoWindow(id, citaWindow.desde, citaWindow.hasta)
      : Promise.resolve(null),
    listCitasForMedicoDay(id, today).then((bundle) => bundle.counts.active),
  ]);
  if (!informes || !otras) notFound();

  const { medico, especialidades, stats, patients, mentions, openReviews } = detail;
  const listParams = {
    tab,
    informes: sp.informes,
    otras: sp.otras,
    dia: sp.dia,
    desde: sp.desde,
    hasta: sp.hasta,
  };
  const name = `${medico.title === "dra" ? "Dra." : "Dr."} ${medico.full_name}`;
  const primary = especialidades.find((e) => e.is_primary);
  const showAccess = can(user.permissions, "users.manage");
  const facts: [string, string][] = [
    ["MPPS", medico.mpps || "Sin MPPS leído"],
    ["Colegio", medico.colegio_number || "—"],
    ["RIF", medico.rif || "—"],
    ["Cédula", showCedula(medico.cedula)],
    ["Teléfono", medico.phone || "—"],
    ["Consultorio", medico.consultorio_address || "—"],
    ["Horario", medico.schedule_text || "—"],
    ["Título", [medico.degree, medico.degree_university].filter(Boolean).join(" · ") || "—"],
    ["Primera atención", stats.firstSeen ? formatDate(stats.firstSeen) : "—"],
    ["Última atención", stats.lastSeen ? formatDate(stats.lastSeen) : "—"],
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { href: "/inicio", label: "Inicio" },
          { href: "/medicos", label: "Médicos" },
          { label: name },
        ]}
      />
      <PageHeader
        eyebrow={primary ? `${primary.area_name} · ${primary.name_es}` : "Médico"}
        title={name}
        description={`Reconocido en ${n(mentions)} ${mentions === 1 ? "mención" : "menciones"} de documentos.`}
        badges={[
          medico.mpps
            ? { label: `MPPS ${medico.mpps}` }
            : { label: "Sin MPPS · por nombre", className: "rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning" },
          ...(medico.is_gps_staff ? [{ label: "Personal GPS" }] : []),
          ...(openReviews > 0
            ? [{ label: `${n(openReviews)} en revisión`, className: "rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning" }]
            : []),
        ]}
        help="esta es la ficha de un médico tal como aparece en los documentos escaneados. Las menciones son las veces que el sistema leyó su nombre. Si no tiene número MPPS, se reconoció solo por el nombre y conviene revisarlo. Las pestañas separan el perfil, los pacientes, los informes y las otras atenciones."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard featured label="Atenciones" value={n(stats.atenciones)} />
        <KpiCard label="Pacientes" value={n(stats.pacientes)} />
        <KpiCard label="Facturas" value={n(stats.facturas)} />
      </div>

      {impersonationError ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {impersonationError}
        </p>
      ) : null}
      {showAccess ? <MedicoAccessCard medicoId={id} doctorName={name} /> : null}

      <EntityTabs
        ariaLabel="Secciones del médico"
        defaultValue={tab}
        variant="line"
        panels={medicoPanels({
          facts,
          especialidades,
          patients,
          patientCount: stats.pacientes,
          informes,
          otras,
          citas,
          citaWindow,
          citasHoy,
          id,
          listParams,
        })}
      />
    </div>
  );
}

function medicoPanels({
  facts,
  especialidades,
  patients,
  patientCount,
  informes,
  otras,
  citas,
  citaWindow,
  citasHoy,
  id,
  listParams,
}: {
  facts: [string, string][];
  especialidades: MedicoEspecialidadRow[];
  patients: MedicoPatientRow[];
  patientCount: number;
  informes: { rows: AtencionRow[]; page: number; total: number };
  otras: { rows: AtencionRow[]; page: number; total: number };
  citas: { rows: CitaRow[]; counts: DayCounts } | null;
  citaWindow: CitaDateWindow;
  citasHoy: number;
  id: string;
  listParams: { tab: string; informes?: string; otras?: string; dia?: string; desde?: string; hasta?: string };
}): EntityTabPanel[] {
  return [
    {
      id: "perfil",
      label: "Perfil",
      title: "Perfil",
      body: (
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Ficha" description="Datos leídos del sello, del membrete y del directorio de la clínica.">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs tracking-wider text-muted-foreground uppercase">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>
          <SectionCard title="Especialidades" description="La principal tiene más evidencia; una subespecialidad gana a su especialidad madre.">
            {especialidades.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningún sello de este médico nombra una especialidad.</p>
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
      body: citas ? (
        <MedicoCitasDayPanel
          window={citaWindow}
          rows={citas.rows}
          counts={citas.counts}
          basePath={`/medicos/${id}`}
          tabId="citas"
          preserveParams={listParams}
          rowHref={(citaId) => `/citas/${citaId}`}
          agendaMedicoId={id}
          emptyHint="Agenda una cita con este médico desde Citas → Nueva cita."
        />
      ) : (
        <p className="text-sm text-muted-foreground">Abre esta pestaña para ver el día.</p>
      ),
    },
    {
      id: "pacientes",
      label: "Pacientes",
      count: n(patientCount),
      title: "Pacientes",
      body: (
        <SectionCard title="Pacientes" description="Personas con al menos una atención de este médico.">
          {patients.length === 0 ? (
            <EmptyState title="Sin pacientes vinculados" hint="Las atenciones de este médico aún no tienen persona resuelta." />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {patients.map((p) => (
                <EntityRow
                  key={`${p.person_id}-${p.especialidad || ""}`}
                  href={`/personas/${p.person_id}`}
                  title={p.full_name || p.identity_number || "Sin nombre"}
                  meta={[p.especialidad, p.last_seen ? `Última ${formatDate(p.last_seen)}` : null].filter(Boolean).join(" · ")}
                  trailing={`${n(p.atenciones)}`}
                />
              ))}
            </div>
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
        <SectionCard title="Informes médicos" description="Informes firmados por este médico.">
          <div id="informes">
            <MedicoInformeList rows={informes.rows} medicoId={id} />
            <Pagination
              page={informes.page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={informes.total}
              shown={informes.rows.length}
              basePath={`/medicos/${id}`}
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
        <SectionCard title="Otras atenciones" description="Órdenes, laboratorios e imágenes de este médico.">
          <div id="otras">
            <AtencionList
              rows={otras.rows}
              hide="medico"
              emptyTitle="Sin otras atenciones"
              emptyHint="Este médico no tiene órdenes, laboratorios ni imágenes vinculadas."
            />
            <Pagination
              page={otras.page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={otras.total}
              shown={otras.rows.length}
              basePath={`/medicos/${id}`}
              searchParams={listParams}
              pageParam="otras"
              hash="otras"
            />
          </div>
        </SectionCard>
      ),
    },
  ];
}
