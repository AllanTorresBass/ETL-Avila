"use client";

import Link from "next/link";
import { CalendarRange } from "lucide-react";
import { useState } from "react";
import {
  addCaracasDays,
  CITA_DAY_PRESETS,
  formatCitaDayShort,
  formatCitaRangeHeading,
  todayInCaracas,
  type CitaDateWindow,
} from "@/lib/cita-day";
import { buildListHref } from "@/lib/list-params";

const pillBase = "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring";
const pillActive = `${pillBase} bg-brand text-white`;
const pillIdle = `${pillBase} border border-border bg-card text-muted-foreground hover:bg-secondary`;

type Props = {
  window: CitaDateWindow;
  basePath: string;
  carry?: Record<string, string | undefined>;
  extraActions?: React.ReactNode;
  /** Desk-only range: today through six days ahead. Médico keeps the single-day presets. */
  showWeekRange?: boolean;
};

function carryWithoutDates(carry: Record<string, string | undefined>) {
  const next = { ...carry };
  delete next.dia;
  delete next.desde;
  delete next.hasta;
  return next;
}

function hrefForPreset(
  basePath: string,
  day: string,
  carry: Record<string, string | undefined>,
): string {
  return buildListHref(basePath, { ...carryWithoutDates(carry), dia: day });
}

function hrefForToday(basePath: string, carry: Record<string, string | undefined>): string {
  return hrefForPreset(basePath, todayInCaracas(), carry);
}

export function CitaDayFilter({ window, basePath, carry = {}, extraActions, showWeekRange = false }: Props) {
  const today = todayInCaracas();
  const weekHasta = addCaracasDays(today, 6);
  const presets = CITA_DAY_PRESETS.map((preset) => ({
    ...preset,
    value: addCaracasDays(today, preset.offset),
  }));
  const presetDay = window.isRange ? null : window.desde;
  const weekMatch = showWeekRange && window.isRange && window.desde === today && window.hasta === weekHasta;
  const presetMatch = weekMatch || (presetDay != null && presets.some((preset) => preset.value === presetDay));
  const [showCustom, setShowCustom] = useState((window.isRange && !weekMatch) || !presetMatch);
  const weekHref = buildListHref(basePath, { ...carryWithoutDates(carry), desde: today, hasta: weekHasta });

  const heading = formatCitaRangeHeading(window);

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-foreground sm:text-base" role="status">
        {heading}
      </p>
      <div className="flex flex-wrap gap-2" aria-label="Día de la agenda">
        {presets.map((preset) => {
          const active = presetDay === preset.value;
          return (
            <Link
              key={preset.id}
              href={hrefForPreset(basePath, preset.value, carry)}
              aria-pressed={active}
              className={active ? pillActive : pillIdle}
            >
              {preset.label}
            </Link>
          );
        })}
        {showWeekRange ? (
          <Link href={weekHref} aria-pressed={weekMatch} className={weekMatch ? pillActive : pillIdle}>
            Esta semana
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => setShowCustom((open) => !open)}
          aria-expanded={showCustom}
          aria-controls="cita-dia-custom"
          className={showCustom && ((window.isRange && !weekMatch) || !presetMatch) ? pillActive : pillIdle}
        >
          <CalendarRange className="mr-1.5 size-4" aria-hidden="true" />
          Otra fecha
        </button>
        {extraActions}
      </div>

      {showCustom ? (
        <form
          id="cita-dia-custom"
          method="get"
          action={basePath}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-muted/40 p-4"
        >
          {Object.entries(carryWithoutDates(carry))
            .filter(([, value]) => value)
            .map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
          <label className="text-xs font-medium text-muted-foreground">
            Desde
            <input
              type="date"
              name="desde"
              defaultValue={window.desde}
              required
              className="mt-1 block min-h-11 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
            />
          </label>
          <label className="text-xs font-medium text-muted-foreground">
            Hasta
            <input
              type="date"
              name="hasta"
              defaultValue={window.hasta}
              required
              className="mt-1 block min-h-11 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
            />
          </label>
          <button type="submit" className="rounded-full border border-border bg-card px-5 py-2.5 text-xs font-medium text-brand">
            Aplicar
          </button>
        </form>
      ) : null}

      {window.isRange || !presetMatch ? (
        <p className="text-xs text-muted-foreground">
          {window.isRange ? (
            <>
              Viendo citas del <span className="font-medium text-foreground">{formatCitaDayShort(window.desde)}</span> al{" "}
              <span className="font-medium text-foreground">{formatCitaDayShort(window.hasta)}</span>.
            </>
          ) : (
            <>
              Viendo citas del <span className="font-medium text-foreground">{formatCitaDayShort(window.desde)}</span>.
            </>
          )}
          <Link href={hrefForToday(basePath, carry)} className="ml-1 font-medium text-brand underline-offset-4 hover:underline">
            Volver a hoy
          </Link>
        </p>
      ) : null}
    </div>
  );
}