import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, ClipboardList } from "lucide-react";
import { CitaAgendaBoard } from "@/components/cita-agenda-board";
import { CitaAssigneeSelect } from "@/components/cita-assignee-select";
import { CitaDayFilter } from "@/components/cita-day-filter";
import { CitaDeskHash } from "@/components/cita-desk-hash";
import { CitaDeskSearch } from "@/components/cita-desk-search";
import { CitaPendingQueue } from "@/components/cita-pending-queue";
import { CitaTratamientoQueue } from "@/components/cita-tratamiento-queue";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import {
  citaMatchesEstado,
  citaMatchesQuery,
  citaMatchesVista,
  countCitaRows,
  parseCitaEstado,
  parseCitaOrden,
  parseCitaPanel,
  parseCitaQuery,
  parseCitaVista,
  type CitaEstado,
  type CitaOrden,
  type CitaPanel,
  type CitaVista,
} from "@/lib/cita-agenda";
import {
  listCitaAssigneeCatalog,
  listCitasForWindow,
  parseCitaDateWindow,
  todayInCaracas,
  type CitaRow,
} from "@/lib/cita-data";
import { nowClockInCaracas } from "@/lib/cita-day";
import { listPendingOrdenItems } from "@/lib/estudio-orden-data";
import { listPendingTratamientoItems } from "@/lib/tratamiento-orden-data";
import { moveTratamientoAction } from "./actions";
import { buildListHref } from "@/lib/list-params";

export const metadata: Metadata = {
  title: "Citas · Ávila GPS",
  description: "Agenda del día, estudios por agendar y tratamientos por aplicar.",
};

export const dynamic = "force-dynamic";

const VISTA_LABELS: Record<CitaVista, string> = {
  abiertas: "Abiertas",
  cerradas: "Cerradas",
  todas: "Todas",
};

const ORDEN_LABELS: Record<CitaOrden, string> = {
  hora: "Por hora",
  medico: "Por médico",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

type DeskExtras = {
  quien?: string;
  vista?: CitaVista;
  q?: string;
  orden?: CitaOrden;
  panel?: CitaPanel;
  estado?: CitaEstado;
};

function citasHrefParams(window: ReturnType<typeof parseCitaDateWindow>, extras: DeskExtras = {}) {
  const dateParams = window.isRange
    ? { desde: window.desde, hasta: window.hasta }
    : { dia: window.desde };
  return {
    ...dateParams,
    ...(extras.quien ? { quien: extras.quien } : {}),
    ...(extras.vista && extras.vista !== "abiertas" ? { vista: extras.vista } : {}),
    ...(extras.q ? { q: extras.q } : {}),
    ...(extras.orden && extras.orden !== "hora" ? { orden: extras.orden } : {}),
    ...(extras.panel && extras.panel !== "agenda" ? { panel: extras.panel } : {}),
    ...(extras.estado ? { estado: extras.estado } : {}),
  };
}

function chipClass(active: boolean): string {
  return `inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium ${
    active ? "bg-brand text-white" : "border border-border bg-card text-muted-foreground hover:bg-secondary"
  }`;
}

function tabClass(active: boolean): string {
  return `inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-medium ${
    active ? "bg-brand text-white" : "text-muted-foreground hover:bg-secondary"
  }`;
}

function sortAssignees(rows: CitaRow[]): [string, string][] {
  return [...new Map(rows.map((row) => [row.assignee_key, row.assignee_label])).entries()].sort((a, b) => {
    const rank = (key: string) => (key.startsWith("medico:") ? 0 : 1);
    const byKind = rank(a[0]) - rank(b[0]);
    if (byKind !== 0) return byKind;
    return a[1].localeCompare(b[1], "es");
  });
}

export default async function CitasPage({
  searchParams,
}: {
  searchParams: Promise<{
    dia?: string | string[];
    desde?: string | string[];
    hasta?: string | string[];
    quien?: string | string[];
    vista?: string | string[];
    q?: string | string[];
    orden?: string | string[];
    panel?: string | string[];
    estado?: string | string[];
    ok?: string | string[];
    error?: string | string[];
  }>;
}) {
  const actor = await requirePermission("citas.read");
  const sp = await searchParams;
  const window = parseCitaDateWindow({
    dia: first(sp.dia),
    desde: first(sp.desde),
    hasta: first(sp.hasta),
  });
  const quien = first(sp.quien);
  const vista = parseCitaVista(first(sp.vista));
  const orden = parseCitaOrden(first(sp.orden));
  const panel = parseCitaPanel(first(sp.panel));
  const estado = parseCitaEstado(first(sp.estado));
  const query = parseCitaQuery(first(sp.q));
  const [{ rows: allRows }, pending, tratamientos, catalog] = await Promise.all([
    listCitasForWindow(window.desde, window.hasta),
    listPendingOrdenItems(),
    listPendingTratamientoItems(),
    listCitaAssigneeCatalog(),
  ]);
  const canManage = can(actor.permissions, "citas.manage");
  const assignees = sortAssignees(allRows);
  const seen = new Set(assignees.map(([key]) => key));
  for (const medico of catalog.medicos) {
    const key = `medico:${medico.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    assignees.push([key, medico.label.replace(/^Dra?\.\s+/i, "")]);
  }
  for (const servicio of catalog.servicios) {
    const key = `servicio:${servicio.code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    assignees.push([key, servicio.label]);
  }
  assignees.sort((a, b) => {
    const rank = (key: string) => (key.startsWith("medico:") ? 0 : 1);
    const byKind = rank(a[0]) - rank(b[0]);
    if (byKind !== 0) return byKind;
    return a[1].localeCompare(b[1], "es");
  });
  if (quien && !assignees.some(([key]) => key === quien)) {
    assignees.push([quien, "Filtro actual"]);
  }
  const scoped = quien ? allRows.filter((row) => row.assignee_key === quien) : allRows;
  const counts = countCitaRows(scoped);
  const visible = scoped.filter(
    (row) =>
      citaMatchesVista(row.status, vista) &&
      citaMatchesEstado(row.status, estado) &&
      citaMatchesQuery(row.person_name, query.q),
  );
  const desk = { quien, vista, q: query.q, orden, panel, estado };
  const href = (patch: DeskExtras = {}, hash?: string) => {
    const next = buildListHref("/citas", citasHrefParams(window, { ...desk, ...patch }));
    return hash ? `${next}${hash}` : next;
  };
  const carry = citasHrefParams(window, desk);
  const closedHref = href({ vista: "cerradas", estado: "" });
  const today = todayInCaracas();
  const deskReturn = href();
  const pendingMesa = pending.length + tratamientos.length;
  const inboxPanel: CitaPanel = panel === "tratamientos" ? "tratamientos" : "ordenes";
  const nuevaHref = `/citas/nueva?dia=${window.desde}`;

  return (
    <div className="space-y-6 pb-8 lg:pb-0">
      <Suspense fallback={null}>
        <CitaDeskHash />
      </Suspense>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          eyebrow="Agenda"
          title="Citas"
          description="Agenda del día, estudios por agendar y tratamientos. Hora de Caracas."
          help="Elige el día, busca al paciente y abre una cita para confirmarla. Los estudios pedidos y los tratamientos publicados están en las pestañas de la mesa."
        />
        <Link
          href={nuevaHref}
          className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium text-white"
        >
          Nueva cita
        </Link>
      </div>
      {!canManage ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Tu cuenta puede crear citas. Para confirmar, cancelar o cambiar una cita existente, pide a quien administra las
          cuentas que active el permiso <span className="font-medium text-foreground">Gestionar citas</span> en tu rol.
        </p>
      ) : null}
      {first(sp.ok) === "creada" ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          Cita guardada.
        </p>
      ) : null}
      {first(sp.ok) === "tratamiento" ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          Tratamiento actualizado.
        </p>
      ) : null}
      {first(sp.error) === "tratamiento" ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          No se pudo cambiar ese tratamiento.
        </p>
      ) : null}

      <div className="sticky top-16 z-20 space-y-2 rounded-3xl border border-border bg-background/90 p-3 shadow-sm backdrop-blur">
        <CitaDayFilter window={window} basePath="/citas" carry={carry} showWeekRange />
        <CitaDeskSearch value={query.typed} carry={carry} />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <CitaAssigneeSelect
          value={quien}
          options={assignees.map(([value, label]) => ({ value, label }))}
          carry={carry}
        />
        <div className="flex flex-wrap gap-2" aria-label="Estado de las citas">
          {(Object.keys(VISTA_LABELS) as CitaVista[]).map((key) => (
            <Link key={key} href={href({ vista: key, estado: "" })} className={chipClass(vista === key && !estado)}>
              {VISTA_LABELS[key]}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Orden de la agenda">
          {(Object.keys(ORDEN_LABELS) as CitaOrden[]).map((key) => (
            <Link key={key} href={href({ orden: key })} className={chipClass(orden === key)}>
              {ORDEN_LABELS[key]}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          featured
          label={window.isRange ? "Citas en el rango" : "Citas del día"}
          value={String(counts.active)}
          hint="Sin contar canceladas."
          icon={<CalendarDays className="size-4" />}
          href={href({ vista: "todas", estado: "", panel: "agenda" })}
        />
        <KpiCard
          label="Confirmadas"
          value={String(counts.confirmadas)}
          href={href({ vista: "abiertas", estado: "confirmada", panel: "agenda" })}
          active={estado === "confirmada"}
        />
        <KpiCard
          label="Solicitadas"
          value={String(counts.solicitadas)}
          href={href({ vista: "abiertas", estado: "solicitada", panel: "agenda" })}
          active={estado === "solicitada"}
        />
        <KpiCard
          label="Pendientes de mesa"
          value={String(pendingMesa)}
          hint="Estudios y tratamientos, de cualquier día."
          icon={<ClipboardList className="size-4" />}
          footer={
            <>
              <Link
                href={href({ panel: "ordenes" }, "#ordenes-por-agendar")}
                className="inline-flex min-h-9 items-center rounded-full bg-brand/10 px-3 text-xs font-medium text-brand"
              >
                {pending.length === 1 ? "1 estudio" : `${pending.length} estudios`}
              </Link>
              <Link
                href={href({ panel: "tratamientos" }, "#tratamientos-por-aplicar")}
                className="inline-flex min-h-9 items-center rounded-full bg-brand/10 px-3 text-xs font-medium text-brand"
              >
                {tratamientos.length === 1 ? "1 tratamiento" : `${tratamientos.length} tratamientos`}
              </Link>
            </>
          }
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-3xl border border-border bg-card p-1 lg:hidden" role="tablist" aria-label="Trabajo de la mesa">
        <Link href={href({ panel: "agenda" })} role="tab" aria-selected={panel === "agenda"} className={tabClass(panel === "agenda")}>
          Agenda
        </Link>
        <Link
          href={href({ panel: "ordenes" }, "#ordenes-por-agendar")}
          role="tab"
          aria-selected={panel === "ordenes"}
          className={tabClass(panel === "ordenes")}
        >
          Por agendar ({pending.length})
        </Link>
        <Link
          href={href({ panel: "tratamientos" }, "#tratamientos-por-aplicar")}
          role="tab"
          aria-selected={panel === "tratamientos"}
          className={tabClass(panel === "tratamientos")}
        >
          Tratamientos ({tratamientos.length})
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]">
        <div className={panel === "agenda" ? undefined : "hidden lg:block"}>
          <CitaAgendaBoard
            rows={visible}
            window={window}
            vista={vista}
            quien={quien}
            query={query.q}
            orden={orden}
            closedHref={closedHref}
            today={today}
            nowClock={nowClockInCaracas()}
            nuevaHref={nuevaHref}
          />
        </div>
        <div className={`space-y-4 lg:sticky lg:top-40 ${panel === "agenda" ? "hidden lg:block" : ""}`}>
          <div className="hidden gap-1 rounded-full border border-border bg-card p-1 lg:flex" role="tablist" aria-label="Pendientes de mesa">
            <Link
              href={href({ panel: "ordenes" }, "#ordenes-por-agendar")}
              role="tab"
              aria-selected={inboxPanel === "ordenes"}
              className={tabClass(inboxPanel === "ordenes")}
            >
              Estudios ({pending.length})
            </Link>
            <Link
              href={href({ panel: "tratamientos" }, "#tratamientos-por-aplicar")}
              role="tab"
              aria-selected={inboxPanel === "tratamientos"}
              className={tabClass(inboxPanel === "tratamientos")}
            >
              Tratamientos ({tratamientos.length})
            </Link>
          </div>
          <div className={inboxPanel === "ordenes" ? undefined : "hidden"}>
            <CitaPendingQueue items={pending} day={window.desde} />
          </div>
          <div className={inboxPanel === "tratamientos" ? undefined : "hidden"}>
            <CitaTratamientoQueue
              items={tratamientos}
              canManage={canManage}
              returnTo={deskReturn}
              moveAction={moveTratamientoAction}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
