import type { CitaStatus } from "./access";

const CITA_ESTADOS: readonly CitaStatus[] = ["solicitada", "confirmada", "realizada", "cancelada", "no_asistio"];

function foldDeskQuery(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function citaIsOpen(status: CitaStatus): boolean {
  return status === "solicitada" || status === "confirmada";
}

export type CitaVista = "abiertas" | "cerradas" | "todas";
export type CitaOrden = "hora" | "medico";
export type CitaPanel = "agenda" | "ordenes" | "tratamientos";
export type CitaEstado = CitaStatus | "";

export type CitaCountRow = {
  status: CitaStatus;
};

export type CitaDayCount = {
  active: number;
  confirmadas: number;
  solicitadas: number;
};

export type PendingQueueKey = {
  id: string;
  personId: string;
  personName: string;
  estudioTipoCode: string;
  examLabel: string | null;
  consultCitaId: string;
};

export type CitaDeskQuery = {
  typed: string;
  q: string;
  tooShort: boolean;
};

export function parseCitaVista(value: string | undefined): CitaVista {
  if (value === "cerradas" || value === "todas") return value;
  return "abiertas";
}

export function parseCitaOrden(value: string | undefined): CitaOrden {
  return value === "medico" ? "medico" : "hora";
}

export function parseCitaPanel(value: string | undefined): CitaPanel {
  if (value === "ordenes" || value === "tratamientos") return value;
  return "agenda";
}

export function parseCitaEstado(value: string | undefined): CitaEstado {
  return CITA_ESTADOS.find((status) => status === value) ?? "";
}

/** Desk search stays in the URL. One character is typed, not applied. */
export function parseCitaQuery(value: string | undefined): CitaDeskQuery {
  const typed = (value ?? "").trim().slice(0, 120);
  return {
    typed,
    q: typed.length >= 2 ? typed : "",
    tooShort: typed.length === 1,
  };
}

export function citaMatchesVista(status: CitaStatus, vista: CitaVista): boolean {
  if (vista === "todas") return true;
  return vista === "abiertas" ? citaIsOpen(status) : !citaIsOpen(status);
}

export function citaMatchesEstado(status: CitaStatus, estado: CitaEstado): boolean {
  return estado === "" || status === estado;
}

export function citaMatchesQuery(personName: string, q: string): boolean {
  if (!q) return true;
  return foldDeskQuery(personName).includes(foldDeskQuery(q));
}

/** Day KPIs skip cancelled rows. Realizada and no-show still count as citas of the day. */
export function countCitaRows(rows: CitaCountRow[]): CitaDayCount {
  const counted = rows.filter((row) => row.status !== "cancelada");
  return {
    active: counted.length,
    confirmadas: counted.filter((row) => row.status === "confirmada").length,
    solicitadas: counted.filter((row) => row.status === "solicitada").length,
  };
}

export function pendingDuplicateKey(item: PendingQueueKey): string {
  return `${item.personId}\0${item.estudioTipoCode}\0${item.examLabel ?? ""}\0${item.consultCitaId}`;
}

/** Ids that share patient, study, exam, and consult with at least one other live row. */
export function pendingDuplicateIds(items: PendingQueueKey[]): Set<string> {
  const byKey = new Map<string, string[]>();
  for (const item of items) {
    const key = pendingDuplicateKey(item);
    const list = byKey.get(key) ?? [];
    list.push(item.id);
    byKey.set(key, list);
  }
  const duplicates = new Set<string>();
  for (const ids of byKey.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) duplicates.add(id);
  }
  return duplicates;
}

export function groupPendingByPerson<T extends { personId: string; personName: string }>(
  items: T[],
): { personId: string; personName: string; items: T[] }[] {
  const groups = new Map<string, { personId: string; personName: string; items: T[] }>();
  for (const item of items) {
    const group = groups.get(item.personId) ?? {
      personId: item.personId,
      personName: item.personName,
      items: [],
    };
    group.items.push(item);
    groups.set(item.personId, group);
  }
  return [...groups.values()];
}

/** Accept only `/citas` with an optional query. Reject detail, nueva, and other paths. */
export function safeCitasDeskReturn(raw: string): string | null {
  const value = raw.trim();
  if (!value.startsWith("/citas")) return null;
  try {
    const url = new URL(value, "https://avila.local");
    if (url.origin !== "https://avila.local" || url.pathname !== "/citas") return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}
