import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ClipboardList } from "lucide-react";
import { CitaAgendaBoard, type CitaAgendaGroup } from "@/components/cita-agenda-board";
import { CitaDayFilter } from "@/components/cita-day-filter";
import { CitaPendingQueue } from "@/components/cita-pending-queue";
import { CitaTratamientoQueue } from "@/components/cita-tratamiento-queue";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import {
  citaMatchesVista,
  countCitaRows,
  parseCitaVista,
  type CitaVista,
} from "@/lib/cita-agenda";
import { listCitasForWindow, parseCitaDateWindow, type CitaRow } from "@/lib/cita-data";
import { listPendingOrdenItems } from "@/lib/estudio-orden-data";
import { listPendingTratamientoItems } from "@/lib/tratamiento-orden-data";
import { moveTratamientoAction } from "./actions";
import { buildListHref } from "@/lib/list-params";

export const metadata: Metadata = {
  title: "Citas · Ávila GPS",
  description: "Agenda del día por médico y por servicio.",
};

export const dynamic = "force-dynamic";

const VISTA_LABELS: Record<CitaVista, string> = {
  abiertas: "Abiertas",
  cerradas: "Cerradas",
  todas: "Todas",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function citasHrefParams(
  window: ReturnType<typeof parseCitaDateWindow>,
  extras: { quien?: string; vista?: CitaVista } = {},
) {
  const dateParams = window.isRange
    ? { desde: window.desde, hasta: window.hasta }
    : { dia: window.desde };
  return {
    ...dateParams,
    ...(extras.quien ? { quien: extras.quien } : {}),
    ...(extras.vista && extras.vista !== "abiertas" ? { vista: extras.vista } : {}),
  };
}

function groupCitas(rows: CitaRow[]): CitaAgendaGroup[] {
  const groups = new Map<string, CitaAgendaGroup>();
  for (const row of rows) {
    const group = groups.get(row.assignee_key) ?? { key: row.assignee_key, label: row.assignee_label, rows: [] };
    group.rows.push(row);
    groups.set(row.assignee_key, group);
  }
  return [...groups.values()].sort((a, b) => {
    const rank = (key: string) => (key.startsWith("medico:") ? 0 : 1);
    const byKind = rank(a.key) - rank(b.key);
    if (byKind !== 0) return byKind;
    return a.label.localeCompare(b.label, "es");
  });
}

function chipClass(active: boolean): string {
  return `inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium ${
    active ? "bg-brand/10 text-brand" : "border border-border text-brand"
  }`;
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
  const [{ rows: allRows }, pending, tratamientos] = await Promise.all([
    listCitasForWindow(window.desde, window.hasta),
    listPendingOrdenItems(),
    listPendingTratamientoItems(),
  ]);
  const canManage = can(actor.permissions, "citas.manage");
  const assignees = [...new Map(allRows.map((row) => [row.assignee_key, row.assignee_label])).entries()];
  const scoped = quien ? allRows.filter((row) => row.assignee_key === quien) : allRows;
  const counts = countCitaRows(scoped);
  const visible = scoped.filter((row) => citaMatchesVista(row.status, vista));
  const groups = groupCitas(visible);
  const carry = {
    ...(quien ? { quien } : {}),
    ...(vista !== "abiertas" ? { vista } : {}),
    ...(window.isRange ? { desde: window.desde, hasta: window.hasta } : {}),
  };
  const closedHref = buildListHref("/citas", citasHrefParams(window, { quien, vista: "cerradas" }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          eyebrow="Agenda"
          title="Citas"
          description="Cada cita queda con un médico o con un servicio. El día se lee en hora de Caracas."
          help="Aquí ves las citas del día. Elige otra fecha para ver su agenda y abre una cita para confirmarla, cancelarla o cambiar a quién está asignada."
        />
        <Link href="/citas/nueva" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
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

      <div className="sticky top-16 z-20 space-y-3 rounded-3xl border border-border bg-background/90 p-4 shadow-sm backdrop-blur">
        <CitaDayFilter window={window} basePath="/citas" carry={carry} />
        <div className="flex flex-wrap gap-2" aria-label="Médico o servicio">
          <Link href={buildListHref("/citas", citasHrefParams(window, { vista }))} className={chipClass(!quien)}>
            Todos
          </Link>
          {assignees.map(([key, label]) => (
            <Link
              key={key}
              href={buildListHref("/citas", citasHrefParams(window, { quien: key, vista }))}
              className={chipClass(quien === key)}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Estado de las citas">
          {(Object.keys(VISTA_LABELS) as CitaVista[]).map((key) => (
            <Link
              key={key}
              href={buildListHref("/citas", citasHrefParams(window, { quien, vista: key }))}
              className={chipClass(vista === key)}
            >
              {VISTA_LABELS[key]}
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
        />
        <KpiCard label="Confirmadas" value={String(counts.confirmadas)} />
        <KpiCard label="Solicitadas" value={String(counts.solicitadas)} />
        <KpiCard
          label="Por agendar"
          value={String(pending.length)}
          hint="Estudios pedidos, de cualquier día."
          href="#ordenes-por-agendar"
          icon={<ClipboardList className="size-4" />}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]">
        <CitaAgendaBoard groups={groups} window={window} vista={vista} quien={quien} closedHref={closedHref} />
        <div className="space-y-6">
          <CitaPendingQueue items={pending} />
          <CitaTratamientoQueue items={tratamientos} canManage={canManage} moveAction={moveTratamientoAction} />
        </div>
      </div>
    </div>
  );
}
