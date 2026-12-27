import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { CitaDayFilter } from "@/components/cita-day-filter";
import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { buildListHref } from "@/lib/list-params";
import {
  CITA_PLACE_LABELS,
  CITA_STATUS_LABELS,
  listCitasForWindow,
  parseCitaDateWindow,
  type CitaRow,
} from "@/lib/cita-data";
import { listPendingOrdenItems } from "@/lib/estudio-orden-data";

export const metadata: Metadata = {
  title: "Citas · Ávila GPS",
  description: "Agenda del día por médico y por servicio.",
};

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function meta(row: CitaRow, showDay: boolean): string {
  const place = CITA_PLACE_LABELS[row.place];
  const detail = row.exam_label ? `${row.exam_label} · ${place}` : place;
  return showDay ? `${row.day_label} · ${detail}` : detail;
}

function citasHrefParams(window: ReturnType<typeof parseCitaDateWindow>, quien?: string) {
  const dateParams = window.isRange
    ? { desde: window.desde, hasta: window.hasta }
    : { dia: window.desde };
  return quien ? { ...dateParams, quien } : dateParams;
}

export default async function CitasPage({
  searchParams,
}: {
  searchParams: Promise<{
    dia?: string | string[];
    desde?: string | string[];
    hasta?: string | string[];
    quien?: string | string[];
    ok?: string | string[];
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
  const [{ rows: allRows, counts }, pending] = await Promise.all([
    listCitasForWindow(window.desde, window.hasta),
    listPendingOrdenItems(),
  ]);
  const canManage = can(actor.permissions, "citas.manage");
  const assignees = [...new Map(allRows.map((row) => [row.assignee_key, row.assignee_label])).entries()];
  const rows = quien ? allRows.filter((row) => row.assignee_key === quien) : allRows;
  const groups = new Map<string, { label: string; rows: CitaRow[] }>();
  for (const row of rows) {
    const group = groups.get(row.assignee_key) ?? { label: row.assignee_label, rows: [] };
    group.rows.push(row);
    groups.set(row.assignee_key, group);
  }
  const orderedGroups = [...groups.entries()].sort((a, b) => {
    const rank = (key: string) => (key.startsWith("medico:") ? 0 : 1);
    const byKind = rank(a[0]) - rank(b[0]);
    if (byKind !== 0) return byKind;
    return a[1].label.localeCompare(b[1].label, "es");
  });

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
      {pending.length > 0 ? (
        <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Órdenes por agendar</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              El médico pidió estos estudios. Agenda cada uno con el día, la hora y el lugar.
            </p>
          </div>
          <ul className="space-y-2">
            {pending.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{item.personName}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.studyLabel} · {item.medicoName} · consulta {item.consultDayLabel}
                  </p>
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
      ) : null}
      <CitaDayFilter
        window={window}
        basePath="/citas"
        carry={
          quien
            ? window.isRange
              ? { quien, desde: window.desde, hasta: window.hasta }
              : { quien, dia: window.desde }
            : window.isRange
              ? { desde: window.desde, hasta: window.hasta }
              : {}
        }
      />
      <div className="flex flex-wrap gap-2">
        <Link
          href={buildListHref("/citas", citasHrefParams(window))}
          className={`rounded-full px-4 py-2 text-xs font-medium ${quien ? "border border-border text-brand" : "bg-brand/10 text-brand"}`}
        >
          Todos
        </Link>
        {assignees.map(([key, label]) => (
          <Link
            key={key}
            href={buildListHref("/citas", citasHrefParams(window, key))}
            className={`rounded-full px-4 py-2 text-xs font-medium ${quien === key ? "bg-brand/10 text-brand" : "border border-border text-brand"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          featured
          label={window.isRange ? "Citas en el rango" : "Citas del día"}
          value={String(counts.active)}
          icon={<CalendarDays className="size-4" />}
        />
        <KpiCard label="Confirmadas" value={String(counts.confirmadas)} />
        <KpiCard label="Solicitadas" value={String(counts.solicitadas)} />
      </div>
      {orderedGroups.length === 0 ? (
        <EmptyState
          title={quien ? "Nada con ese filtro" : window.isRange ? "No hay citas en este rango" : "No hay citas este día"}
          hint="Crea la primera cita con Nueva cita."
          action={{ href: "/citas/nueva", label: "Nueva cita" }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {orderedGroups.map(([key, group]) => (
            <section key={key} className="space-y-3">
              <h2 className="text-lg font-medium">{group.label}</h2>
              <div className="space-y-2">
                {group.rows.map((row) => (
                  <EntityRow
                    key={row.id}
                    href={`/citas/${row.id}`}
                    title={`${row.time_label}–${row.end_label} ${row.person_name}`}
                    meta={meta(row, window.isRange)}
                    badges={[CITA_STATUS_LABELS[row.status]]}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
