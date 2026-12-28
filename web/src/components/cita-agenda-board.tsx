import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import type { CitaOrden, CitaVista } from "@/lib/cita-agenda";
import { formatCitaDayHeading, type CitaDateWindow } from "@/lib/cita-day";
import {
  CITA_PLACE_LABELS,
  CITA_STATUS_LABELS,
  CITA_STATUS_TONES,
  citaIsOpen,
} from "@/lib/cita-labels";
import type { CitaRow } from "@/lib/cita-data";
import { formatDateEs } from "@/lib/format";

export type CitaAgendaGroup = {
  key: string;
  label: string;
  rows: CitaRow[];
};

export interface CitaAgendaBoardProps {
  rows: CitaRow[];
  window: CitaDateWindow;
  vista: CitaVista;
  quien: string;
  query: string;
  orden: CitaOrden;
  closedHref: string;
  today: string;
  nowClock: string;
  nuevaHref?: string;
}

function citaMeta(row: CitaRow, showAssignee: boolean, showDay: boolean): string {
  const place = CITA_PLACE_LABELS[row.place];
  const detail = row.exam_label ? `${row.exam_label} · ${place}` : place;
  const withAssignee = showAssignee ? `${row.assignee_label} · ${detail}` : detail;
  return showDay ? `${formatDateEs(row.day_label)} · ${withAssignee}` : withAssignee;
}

function sortByClock(rows: CitaRow[]): CitaRow[] {
  return [...rows].sort((a, b) => {
    const byDay = a.day_label.localeCompare(b.day_label);
    if (byDay !== 0) return byDay;
    const byTime = a.time_label.localeCompare(b.time_label);
    if (byTime !== 0) return byTime;
    return a.person_name.localeCompare(b.person_name, "es");
  });
}

function sortByAssigneeThenClock(rows: CitaRow[]): CitaRow[] {
  return [...rows].sort((a, b) => {
    const open = Number(citaIsOpen(b.status)) - Number(citaIsOpen(a.status));
    if (open !== 0) return open;
    const byDay = a.day_label.localeCompare(b.day_label);
    if (byDay !== 0) return byDay;
    return a.time_label.localeCompare(b.time_label);
  });
}

function groupByAssignee(rows: CitaRow[]): CitaAgendaGroup[] {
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

function CitaAgendaRow({
  row,
  showAssignee,
  showDay,
}: {
  row: CitaRow;
  showAssignee: boolean;
  showDay: boolean;
}) {
  const closed = !citaIsOpen(row.status);
  return (
    <EntityRow
      href={`/citas/${row.id}`}
      title={row.person_name}
      leading={
        <span className="flex min-w-16 flex-col rounded-2xl bg-muted/70 px-3 py-2 text-center">
          <span className="text-sm font-semibold tabular-nums text-foreground">{row.time_label}</span>
          <span className="text-[11px] text-muted-foreground">{row.end_label}</span>
        </span>
      }
      badges={[{ label: CITA_STATUS_LABELS[row.status], className: CITA_STATUS_TONES[row.status] }]}
      meta={citaMeta(row, showAssignee, showDay)}
      className={closed ? "opacity-70" : undefined}
    />
  );
}

function NowMarker() {
  return (
    <p
      role="status"
      className="flex items-center gap-3 py-1 text-xs font-semibold tracking-wide text-brand uppercase"
    >
      <span className="h-px flex-1 bg-brand/40" aria-hidden="true" />
      Ahora
      <span className="h-px flex-1 bg-brand/40" aria-hidden="true" />
    </p>
  );
}

function ClockList({
  rows,
  showAssignee,
  showDay,
  markNow,
  nowClock,
}: {
  rows: CitaRow[];
  showAssignee: boolean;
  showDay: boolean;
  markNow: boolean;
  nowClock: string;
}) {
  const ordered = sortByClock(rows);
  const upcoming = markNow ? ordered.findIndex((row) => row.time_label >= nowClock) : -1;
  const markerAt = !markNow ? -1 : upcoming === -1 ? ordered.length : upcoming;

  return (
    <div className="space-y-2">
      {ordered.map((row, index) => (
        <div key={row.id} className="space-y-2">
          {index === markerAt ? <NowMarker /> : null}
          <CitaAgendaRow row={row} showAssignee={showAssignee} showDay={showDay} />
        </div>
      ))}
      {markerAt === ordered.length ? <NowMarker /> : null}
    </div>
  );
}

function AssigneeSection({ group }: { group: CitaAgendaGroup }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium text-foreground">{group.label}</h2>
      <div className="space-y-2">
        {sortByAssigneeThenClock(group.rows).map((row) => (
          <CitaAgendaRow key={row.id} row={row} showAssignee={false} showDay={false} />
        ))}
      </div>
    </section>
  );
}

function emptyCopy(
  quien: string,
  query: string,
  window: CitaDateWindow,
  vista: CitaVista,
): { title: string; hint: string } {
  if (query) {
    return { title: "Nadie con ese nombre", hint: "Prueba otro nombre o quita la búsqueda." };
  }
  if (quien) {
    return { title: "Nada con ese filtro", hint: "Prueba otro médico o servicio, o vuelve a Todos." };
  }
  if (vista === "cerradas") {
    return {
      title: window.isRange ? "No hay citas cerradas en este rango" : "No hay citas cerradas este día",
      hint: "Las citas realizadas, canceladas o sin asistencia aparecen aquí.",
    };
  }
  if (vista === "abiertas") {
    return {
      title: window.isRange ? "No hay citas abiertas en este rango" : "No hay citas abiertas este día",
      hint: "Crea la primera cita con Nueva cita, o abre Cerradas si buscas una cita cancelada.",
    };
  }
  return {
    title: window.isRange ? "No hay citas en este rango" : "No hay citas este día",
    hint: "Crea la primera cita con Nueva cita.",
  };
}

export function CitaAgendaBoard({
  rows,
  window,
  vista,
  quien,
  query,
  orden,
  closedHref,
  today,
  nowClock,
  nuevaHref = "/citas/nueva",
}: CitaAgendaBoardProps) {
  if (rows.length === 0) {
    const copy = emptyCopy(quien, query, window, vista);
    return (
      <EmptyState
        title={copy.title}
        hint={copy.hint}
        action={
          vista === "abiertas" && !quien && !query
            ? { href: nuevaHref, label: "Nueva cita" }
            : vista === "abiertas"
              ? { href: closedHref, label: "Ver cerradas" }
              : undefined
        }
      />
    );
  }

  const markNow = !window.isRange && window.desde === today;
  const byHour = orden === "hora";

  if (!window.isRange) {
    if (byHour) {
      return <ClockList rows={rows} showAssignee={!quien} showDay={false} markNow={markNow} nowClock={nowClock} />;
    }
    return (
      <div className="space-y-6">
        {groupByAssignee(rows).map((group) => (
          <AssigneeSection key={group.key} group={group} />
        ))}
      </div>
    );
  }

  const days = [...new Set(rows.map((row) => row.day_label))].sort();
  return (
    <div className="space-y-8">
      {days.map((day) => {
        const dayRows = rows.filter((row) => row.day_label === day);
        return (
          <section key={day} className="space-y-4">
            <h2 className="text-base font-semibold text-foreground">{formatCitaDayHeading(day)}</h2>
            {byHour ? (
              <ClockList rows={dayRows} showAssignee={!quien} showDay={false} markNow={false} nowClock={nowClock} />
            ) : (
              <div className="space-y-6">
                {groupByAssignee(dayRows).map((group) => (
                  <AssigneeSection key={`${day}-${group.key}`} group={group} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
