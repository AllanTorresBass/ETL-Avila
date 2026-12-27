"use client";

import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { CitaDayFilter } from "@/components/cita-day-filter";
import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import { KpiCard } from "@/components/kpi-card";
import { SectionCard } from "@/components/section-card";
import { formatCitaDayHeading, type CitaDateWindow } from "@/lib/cita-day";
import {
  CITA_PLACE_LABELS,
  CITA_STATUS_LABELS,
  type CitaDayCounts,
  type CitaDayRow,
} from "@/lib/cita-labels";
import { buildListHref } from "@/lib/list-params";

function citaMeta(row: CitaDayRow, showDay: boolean): string {
  const place = CITA_PLACE_LABELS[row.place];
  const detail = row.exam_label ? `${row.exam_label} · ${place}` : place;
  if (!showDay || !row.day_label) return detail;
  return `${row.day_label} · ${detail}`;
}

function groupRowsByDay(rows: CitaDayRow[]): { day: string; rows: CitaDayRow[] }[] {
  const groups = new Map<string, CitaDayRow[]>();
  for (const row of rows) {
    const key = row.day_label ?? "";
    const bucket = groups.get(key) ?? [];
    bucket.push(row);
    groups.set(key, bucket);
  }
  return [...groups.entries()].map(([day, dayRows]) => ({ day, rows: dayRows }));
}

function orderHint(count: number | undefined): string | null {
  if (!count) return null;
  return count === 1 ? "1 estudio pedido" : `${count} estudios pedidos`;
}

function CitaRowList({
  rows,
  isRange,
  rowHref,
  orderCounts,
}: {
  rows: CitaDayRow[];
  isRange: boolean;
  rowHref?: (citaId: string) => string;
  orderCounts?: Record<string, number>;
}) {
  const renderRow = (row: CitaDayRow) => {
    const hint = orderHint(orderCounts?.[row.id]);
    const meta = [citaMeta(row, isRange), hint].filter(Boolean).join(" · ");
    return rowHref ? (
      <EntityRow
        key={row.id}
        href={rowHref(row.id)}
        title={`${row.time_label}–${row.end_label} ${row.person_name}`}
        meta={meta}
        badges={[CITA_STATUS_LABELS[row.status]]}
      />
    ) : (
      <article
        key={row.id}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-muted/60 px-4 py-3"
      >
        <div className="w-16 shrink-0 text-center tabular-nums text-sm font-medium">
          {row.time_label}
          <span className="block text-xs text-muted-foreground">{row.end_label}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">{row.person_name}</p>
          <p className="text-sm text-muted-foreground">{[citaMeta(row, false), hint].filter(Boolean).join(" · ")}</p>
        </div>
        <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
          {CITA_STATUS_LABELS[row.status]}
        </span>
      </article>
    );
  };

  if (!isRange) {
    return <div className="space-y-2">{rows.map((row) => renderRow(row))}</div>;
  }

  const grouped = groupRowsByDay(rows);
  return (
    <div className="space-y-6">
      {grouped.map((group) => (
        <section key={group.day || "sin-dia"} className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            {group.day ? formatCitaDayHeading(group.day) : "Sin fecha"}
          </h3>
          <div className="space-y-2">{group.rows.map((row) => renderRow(row))}</div>
        </section>
      ))}
    </div>
  );
}

type Props = {
  window: CitaDateWindow;
  rows: CitaDayRow[];
  counts: CitaDayCounts;
  basePath: string;
  tabId: string;
  preserveParams?: Record<string, string | undefined>;
  rowHref?: (citaId: string) => string;
  agendaMedicoId?: string;
  orderCounts?: Record<string, number>;
  emptyHint: string;
};

export function MedicoCitasDayPanel({
  window,
  rows,
  counts,
  basePath,
  tabId,
  preserveParams,
  rowHref,
  agendaMedicoId,
  orderCounts,
  emptyHint,
}: Props) {
  const carry = {
    tab: tabId,
    ...Object.fromEntries(
      Object.entries(preserveParams ?? {}).filter(
        ([key]) => key !== "dia" && key !== "desde" && key !== "hasta" && key !== "tab",
      ),
    ),
  };

  const agendaHref = agendaMedicoId
    ? buildListHref("/citas", {
        quien: `medico:${agendaMedicoId}`,
        ...(window.isRange
          ? { desde: window.desde, hasta: window.hasta }
          : { dia: window.desde }),
      })
    : undefined;

  const kpiLabel = window.isRange ? "Citas en el rango" : "Citas del día";
  const emptyTitle = window.isRange ? "No hay citas en este rango" : "No hay citas este día";

  return (
    <SectionCard
      title="Citas asignadas"
      description={
        window.isRange
          ? "Pacientes agendados contigo entre las fechas elegidas. Abre una consulta confirmada para pedir estudios. La hora se lee en Caracas."
          : "Pacientes agendados contigo este día. Abre una consulta confirmada para pedir estudios. La hora se lee en Caracas."
      }
    >
      <div className="mb-4">
        <CitaDayFilter
          window={window}
          basePath={basePath}
          carry={carry}
          extraActions={
            agendaHref ? (
              <Link
                href={agendaHref}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-brand hover:bg-secondary"
              >
                Abrir en agenda
              </Link>
            ) : undefined
          }
        />
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <KpiCard featured label={kpiLabel} value={String(counts.active)} icon={<CalendarDays className="size-4" />} />
        <KpiCard label="Confirmadas" value={String(counts.confirmadas)} />
        <KpiCard label="Solicitadas" value={String(counts.solicitadas)} />
      </div>

      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} hint={emptyHint} />
      ) : (
        <CitaRowList rows={rows} isRange={window.isRange} rowHref={rowHref} orderCounts={orderCounts} />
      )}
    </SectionCard>
  );
}