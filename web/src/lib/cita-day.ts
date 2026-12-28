const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isRealDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const CARACAS_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Caracas",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar date `YYYY-MM-DD` in Caracas. */
export function todayInCaracas(now = new Date()): string {
  return CARACAS_DATE.format(now);
}

export function parseCitaDay(value: string | undefined, now = new Date()): string {
  const day = value?.trim() ?? "";
  return isRealDay(day) ? day : todayInCaracas(now);
}

/** Shift a Caracas calendar day by `delta` days (negative allowed). */
export function addCaracasDays(day: string, delta: number): string {
  if (!isRealDay(day)) return todayInCaracas();
  const [year, month, d] = day.split("-").map(Number);
  const anchor = new Date(Date.UTC(year, month - 1, d + delta, 12));
  return CARACAS_DATE.format(anchor);
}

/** Uppercase only the first letter so Spanish month names stay lowercase. */
export function withLeadingCapital(value: string): string {
  if (!value) return "";
  return value.charAt(0).toLocaleUpperCase("es-VE") + value.slice(1);
}

export function formatCitaDayHeading(day: string): string {
  if (!isRealDay(day)) return "";
  const [year, month, d] = day.split("-").map(Number);
  const anchor = new Date(Date.UTC(year, month - 1, d, 12));
  return withLeadingCapital(
    new Intl.DateTimeFormat("es-VE", {
      timeZone: "America/Caracas",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(anchor),
  );
}

export function formatCitaDayShort(day: string): string {
  if (!isRealDay(day)) return "";
  const [year, month, d] = day.split("-").map(Number);
  const anchor = new Date(Date.UTC(year, month - 1, d, 12));
  return withLeadingCapital(
    new Intl.DateTimeFormat("es-VE", {
      timeZone: "America/Caracas",
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(anchor),
  );
}

export const CITA_DAY_PRESETS = [
  { id: "hoy", label: "Hoy", offset: 0 },
  { id: "manana", label: "Mañana", offset: 1 },
  { id: "siete", label: "En una semana", offset: 7 },
] as const;

const CARACAS_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Caracas",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Clock `HH:MM` in Caracas. */
export function nowClockInCaracas(now = new Date()): string {
  return CARACAS_CLOCK.format(now);
}

export type CitaDateWindow = {
  desde: string;
  hasta: string;
  /** `true` when more than one calendar day is selected. */
  isRange: boolean;
};

/** Resolve `dia` or `desde`/`hasta` into one inclusive Caracas window. */
export function parseCitaDateWindow(input: {
  dia?: string | undefined;
  desde?: string | undefined;
  hasta?: string | undefined;
}): CitaDateWindow {
  const desdeRaw = input.desde?.trim() ?? "";
  const hastaRaw = input.hasta?.trim() ?? "";
  if (isRealDay(desdeRaw) && isRealDay(hastaRaw)) {
    const desde = desdeRaw <= hastaRaw ? desdeRaw : hastaRaw;
    const hasta = hastaRaw >= desdeRaw ? hastaRaw : desdeRaw;
    return { desde, hasta, isRange: desde !== hasta };
  }
  const day = parseCitaDay(input.dia);
  return { desde: day, hasta: day, isRange: false };
}

export function formatCitaRangeHeading(window: CitaDateWindow): string {
  if (!window.isRange) return formatCitaDayHeading(window.desde);
  return `Del ${formatCitaDayShort(window.desde)} al ${formatCitaDayShort(window.hasta)}`;
}