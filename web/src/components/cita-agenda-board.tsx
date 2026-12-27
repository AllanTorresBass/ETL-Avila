import { EmptyState } from "@/components/empty-state";
import { EntityRow } from "@/components/entity-row";
import type { CitaVista } from "@/lib/cita-agenda";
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
  groups: CitaAgendaGroup[];
  window: CitaDateWindow;
  vista: CitaVista;
  quien: string;
  closedHref: string;
}

function citaMeta(row: CitaRow, showDay: boolean): string {
  const place = CITA_PLACE_LABELS[row.place];
  const detail = row.exam_label ? `${row.exam_label} · ${place}` : place;
  return showDay ? `${formatDateEs(row.day_label)} · ${detail}` : detail;
}

function sortRows(rows: CitaRow[]): CitaRow[] {
  return [...rows].sort((a, b) => {
    const open = Number(citaIsOpen(b.status)) - Number(citaIsOpen(a.status));
    if (open !== 0) return open;
    const byDay = a.day_label.localeCompare(b.day_label);
    if (byDay !== 0) return byDay;
    return a.time_label.localeCompare(b.time_label);
  });
}

function CitaAgendaRow({ row, showDay }: { row: CitaRow; showDay: boolean }) {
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
      meta={citaMeta(row, showDay)}
      trailing="Abrir"
      className={closed ? "opacity-70" : undefined}
    />
  );
}

function AssigneeSection({ group, showDay }: { group: CitaAgendaGroup; showDay: boolean }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium text-foreground">{group.label}</h2>
      <div className="space-y-2">
        {sortRows(group.rows).map((row) => (
          <CitaAgendaRow key={row.id} row={row} showDay={showDay} />
        ))}
      </div>
    </section>
  );
}

function emptyCopy(quien: string, window: CitaDateWindow, vista: CitaVista): { title: string; hint: string } {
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

export function CitaAgendaBoard({ groups, window, vista, quien, closedHref }: CitaAgendaBoardProps) {
  if (groups.length === 0) {
    const copy = emptyCopy(quien, window, vista);
    return (
      <EmptyState
        title={copy.title}
        hint={copy.hint}
        action={
          vista === "abiertas" && !quien
            ? { href: "/citas/nueva", label: "Nueva cita" }
            : vista === "abiertas"
              ? { href: closedHref, label: "Ver cerradas" }
              : undefined
        }
      />
    );
  }

  if (!window.isRange) {
    return (
      <div className="space-y-6">
        {groups.map((group) => (
          <AssigneeSection key={group.key} group={group} showDay={false} />
        ))}
      </div>
    );
  }

  const days = [...new Set(groups.flatMap((group) => group.rows.map((row) => row.day_label)))].sort();
  return (
    <div className="space-y-8">
      {days.map((day) => {
        const dayGroups = groups
          .map((group) => ({ ...group, rows: group.rows.filter((row) => row.day_label === day) }))
          .filter((group) => group.rows.length > 0);
        return (
          <section key={day} className="space-y-4">
            <h2 className="text-base font-semibold text-foreground">{formatCitaDayHeading(day)}</h2>
            <div className="space-y-6">
              {dayGroups.map((group) => (
                <AssigneeSection key={`${day}-${group.key}`} group={group} showDay={false} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
