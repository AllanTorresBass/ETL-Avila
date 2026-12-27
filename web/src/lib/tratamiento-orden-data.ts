import { isUuid } from "@/lib/client-data";
import { getCita, type CitaPlace } from "@/lib/cita-data";
import { sql } from "@/lib/db";
import { formatDateEs } from "@/lib/format";

const CODE = /^[a-z][a-z0-9_]{0,63}$/;

export type TratamientoWriteError = "datos" | "estado" | "vacio" | "duplicado" | "catalogo" | "permiso";

export type TratamientoItemStatus = "borrador" | "pendiente" | "en_curso" | "aplicado" | "cancelada";

export type TratamientoRoute = {
  code: string;
  name: string;
};

export type TratamientoItemInput = {
  route: string;
  label: string;
  dose: string;
  frequency: string;
  duration: string;
  place: string;
  notes: string;
};

export type TratamientoItemView = {
  id: string;
  routeCode: string;
  routeName: string;
  label: string;
  doseText: string | null;
  frequencyText: string | null;
  durationText: string | null;
  place: CitaPlace;
  notes: string | null;
  status: TratamientoItemStatus;
  statusLabel: string;
};

export type TratamientoOrdenView = {
  id: string;
  personId: string;
  personName: string;
  consultCitaId: string;
  consultDay: string;
  consultDayLabel: string;
  consultTime: string;
  notes: string | null;
  status: "borrador" | "publicada";
  createdAt: string;
  createdByStaffName: string | null;
  items: TratamientoItemView[];
};

export type PendingTratamientoItem = {
  id: string;
  personId: string;
  personName: string;
  medicoName: string;
  routeName: string;
  label: string;
  doseText: string | null;
  frequencyText: string | null;
  durationText: string | null;
  place: CitaPlace;
  status: "pendiente" | "en_curso";
  statusLabel: string;
  consultCitaId: string;
  consultDayLabel: string;
  consultTime: string;
};

const ITEM_STATUS_LABELS: Record<TratamientoItemStatus, string> = {
  borrador: "Borrador",
  pendiente: "Por aplicar",
  en_curso: "En curso",
  aplicado: "Aplicado",
  cancelada: "Cancelada",
};

function text(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return value == null ? null : String(value);
}

function clip(value: string, max: number): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function isPlace(value: unknown): value is CitaPlace {
  return value === "hogar" || value === "consultorio";
}

function isItemStatus(value: unknown): value is TratamientoItemStatus {
  return (
    value === "borrador" ||
    value === "pendiente" ||
    value === "en_curso" ||
    value === "aplicado" ||
    value === "cancelada"
  );
}

function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export function tratamientoItemStatusLabel(status: TratamientoItemStatus): string {
  return ITEM_STATUS_LABELS[status];
}

export function isOpenTratamientoItem(item: TratamientoItemView): boolean {
  return item.status === "pendiente" || item.status === "en_curso";
}

async function writableConsult(medicoId: string, consultCitaId: string) {
  if (!isUuid(medicoId) || !isUuid(consultCitaId)) return { error: "datos" as const };
  const cita = await getCita(consultCitaId);
  if (!cita || cita.medico_id !== medicoId) return { error: "permiso" as const };
  if (cita.status !== "confirmada" && cita.status !== "realizada") return { error: "estado" as const };
  return { error: null, cita };
}

export async function listTratamientoCatalog(): Promise<TratamientoRoute[]> {
  const db = sql();
  const rows = await db`
    SELECT code, name_es
    FROM avila.tratamiento_catalogo
    WHERE hidden = false
    ORDER BY sort_order, name_es
  `;
  return rows.flatMap((row) => {
    if (typeof row.code !== "string" || typeof row.name_es !== "string") return [];
    return [{ code: row.code, name: row.name_es }];
  });
}

async function catalogHas(code: string): Promise<boolean> {
  if (!CODE.test(code)) return false;
  const db = sql();
  const [row] = await db`
    SELECT code FROM avila.tratamiento_catalogo
    WHERE code = ${code} AND hidden = false
    LIMIT 1
  `;
  return typeof row?.code === "string";
}

function normalizeItems(
  items: TratamientoItemInput[],
  fallbackPlace: CitaPlace,
): { error: TratamientoWriteError } | { error: null; items: Required<TratamientoItemInput>[] } {
  const resolved: Required<TratamientoItemInput>[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const route = item.route.trim();
    const label = item.label.trim().slice(0, 200);
    if (!CODE.test(route) || !label) return { error: "datos" };
    const place = isPlace(item.place) ? item.place : fallbackPlace;
    const key = `${route}\0${label.toLocaleLowerCase("es")}`;
    if (seen.has(key)) return { error: "duplicado" };
    seen.add(key);
    resolved.push({
      route,
      label,
      dose: item.dose.trim().slice(0, 120),
      frequency: item.frequency.trim().slice(0, 120),
      duration: item.duration.trim().slice(0, 120),
      place,
      notes: item.notes.trim().slice(0, 500),
    });
  }
  return { error: null, items: resolved };
}

async function liveDuplicate(
  consultCitaId: string,
  route: string,
  label: string,
  ignoreOrdenId: string | null,
): Promise<boolean> {
  const db = sql();
  const [row] = await db`
    SELECT i.id
    FROM avila.tratamiento_orden_item i
    JOIN avila.tratamiento_orden o ON o.id = i.orden_id
    WHERE o.consult_cita_id = ${consultCitaId}::uuid
      AND i.route_code = ${route}
      AND lower(i.label) = ${label.toLocaleLowerCase("es")}
      AND i.status IN ('pendiente', 'en_curso', 'aplicado')
      AND (${ignoreOrdenId}::uuid IS NULL OR o.id <> ${ignoreOrdenId}::uuid)
    LIMIT 1
  `;
  return Boolean(row);
}

async function replaceDraftItems(ordenId: string, items: Required<TratamientoItemInput>[]): Promise<TratamientoWriteError | null> {
  const db = sql();
  await db`DELETE FROM avila.tratamiento_orden_item WHERE orden_id = ${ordenId}::uuid`;
  try {
    for (const item of items) {
      await db`
        INSERT INTO avila.tratamiento_orden_item (
          orden_id, route_code, label, dose_text, frequency_text, duration_text, place, notes, status
        )
        VALUES (
          ${ordenId}::uuid,
          ${item.route},
          ${item.label},
          ${clip(item.dose, 120)},
          ${clip(item.frequency, 120)},
          ${clip(item.duration, 120)},
          ${item.place},
          ${clip(item.notes, 500)},
          'borrador'
        )
      `;
    }
  } catch (error) {
    if (isUniqueViolation(error)) return "duplicado";
    throw error;
  }
  return null;
}

export async function saveTratamientoDraft(input: {
  medicoId: string;
  consultCitaId: string;
  items: TratamientoItemInput[];
  notes: string;
  createdByUserId?: string | null;
}): Promise<{ error: TratamientoWriteError } | { error: null; ordenId: string | null }> {
  if (input.createdByUserId && !isUuid(input.createdByUserId)) return { error: "datos" };
  const gate = await writableConsult(input.medicoId, input.consultCitaId);
  if (gate.error || !("cita" in gate) || !gate.cita) return { error: gate.error ?? "datos" };
  const cita = gate.cita;
  const normalized = normalizeItems(input.items, cita.place);
  if (normalized.error || !("items" in normalized)) return { error: normalized.error ?? "datos" };

  for (const item of normalized.items) {
    if (!(await catalogHas(item.route))) return { error: "catalogo" };
    if (await liveDuplicate(cita.id, item.route, item.label, null)) return { error: "duplicado" };
  }

  const notes = clip(input.notes, 500);
  const createdByUserId = input.createdByUserId ?? null;
  const db = sql();
  const [existing] = await db`
    SELECT id::text AS id
    FROM avila.tratamiento_orden
    WHERE consult_cita_id = ${cita.id}::uuid AND status = 'borrador'
    LIMIT 1
  `;

  if (normalized.items.length === 0) {
    if (typeof existing?.id === "string") {
      await db`DELETE FROM avila.tratamiento_orden WHERE id = ${existing.id}::uuid AND status = 'borrador'`;
    }
    return { error: null, ordenId: null };
  }

  let ordenId = typeof existing?.id === "string" ? existing.id : null;
  if (!ordenId) {
    const [created] = await db`
      INSERT INTO avila.tratamiento_orden (person_id, medico_id, consult_cita_id, notes, status, created_by_user_id)
      VALUES (
        ${cita.person_id}::uuid,
        ${input.medicoId}::uuid,
        ${cita.id}::uuid,
        ${notes},
        'borrador',
        ${createdByUserId}::uuid
      )
      RETURNING id::text AS id
    `;
    if (typeof created?.id !== "string") return { error: "datos" };
    ordenId = created.id;
  } else {
    await db`
      UPDATE avila.tratamiento_orden
      SET notes = ${notes}, created_by_user_id = ${createdByUserId}::uuid, updated_at = now()
      WHERE id = ${ordenId}::uuid AND status = 'borrador'
    `;
  }

  const replaceError = await replaceDraftItems(ordenId, normalized.items);
  if (replaceError) return { error: replaceError };
  return { error: null, ordenId };
}

export async function publishTratamientoOrden(input: {
  medicoId: string;
  consultCitaId: string;
  items: TratamientoItemInput[];
  notes: string;
  createdByUserId?: string | null;
}): Promise<{ error: TratamientoWriteError } | { error: null; ordenId: string }> {
  const saved = await saveTratamientoDraft(input);
  if (saved.error) return { error: saved.error };
  if (!saved.ordenId) return { error: "vacio" };

  const db = sql();
  const items = await db`
    SELECT id::text AS id, route_code, label
    FROM avila.tratamiento_orden_item
    WHERE orden_id = ${saved.ordenId}::uuid
  `;
  if (items.length === 0) return { error: "vacio" };

  for (const item of items) {
    if (typeof item.route_code !== "string" || typeof item.label !== "string") return { error: "datos" };
    if (await liveDuplicate(input.consultCitaId, item.route_code, item.label, saved.ordenId)) {
      return { error: "duplicado" };
    }
  }

  await db`
    UPDATE avila.tratamiento_orden_item
    SET status = 'pendiente', updated_at = now()
    WHERE orden_id = ${saved.ordenId}::uuid AND status = 'borrador'
  `;
  await db`
    UPDATE avila.tratamiento_orden
    SET status = 'publicada', published_at = now(), updated_at = now()
    WHERE id = ${saved.ordenId}::uuid AND status = 'borrador'
  `;
  return { error: null, ordenId: saved.ordenId };
}

export async function cancelTratamientoItem(input: {
  medicoId: string;
  itemId: string;
}): Promise<{ error: TratamientoWriteError } | { error: null; consultCitaId: string }> {
  if (!isUuid(input.medicoId) || !isUuid(input.itemId)) return { error: "datos" };
  const db = sql();
  const [row] = await db`
    SELECT i.id::text AS id, i.status, o.consult_cita_id::text AS consult_cita_id, o.medico_id::text AS medico_id, o.status AS orden_status
    FROM avila.tratamiento_orden_item i
    JOIN avila.tratamiento_orden o ON o.id = i.orden_id
    WHERE i.id = ${input.itemId}::uuid
    LIMIT 1
  `;
  if (!row || row.medico_id !== input.medicoId) return { error: "permiso" };
  if (row.orden_status !== "publicada" || row.status !== "pendiente") return { error: "estado" };
  await db`
    UPDATE avila.tratamiento_orden_item
    SET status = 'cancelada', updated_at = now()
    WHERE id = ${input.itemId}::uuid AND status = 'pendiente'
  `;
  return { error: null, consultCitaId: typeof row.consult_cita_id === "string" ? row.consult_cita_id : "" };
}

const STAFF_MOVES: Record<string, readonly TratamientoItemStatus[]> = {
  pendiente: ["en_curso", "cancelada"],
  en_curso: ["aplicado", "cancelada"],
};

export async function moveTratamientoItemStatus(input: {
  itemId: string;
  status: string;
}): Promise<{ error: TratamientoWriteError } | { error: null; consultCitaId: string }> {
  if (!isUuid(input.itemId) || !isItemStatus(input.status)) return { error: "datos" };
  const db = sql();
  const [row] = await db`
    SELECT i.status, o.consult_cita_id::text AS consult_cita_id, o.status AS orden_status
    FROM avila.tratamiento_orden_item i
    JOIN avila.tratamiento_orden o ON o.id = i.orden_id
    WHERE i.id = ${input.itemId}::uuid
    LIMIT 1
  `;
  if (!row || row.orden_status !== "publicada" || !isItemStatus(row.status)) return { error: "datos" };
  const allowed = STAFF_MOVES[row.status] ?? [];
  if (!allowed.includes(input.status)) return { error: "estado" };
  await db`
    UPDATE avila.tratamiento_orden_item
    SET status = ${input.status}, updated_at = now()
    WHERE id = ${input.itemId}::uuid AND status = ${row.status}
  `;
  return { error: null, consultCitaId: typeof row.consult_cita_id === "string" ? row.consult_cita_id : "" };
}

export async function cancelOpenTratamientosForConsult(consultCitaId: string): Promise<void> {
  if (!isUuid(consultCitaId)) return;
  const db = sql();
  await db`
    UPDATE avila.tratamiento_orden_item AS i
    SET status = 'cancelada', updated_at = now()
    FROM avila.tratamiento_orden AS o
    WHERE i.orden_id = o.id
      AND o.consult_cita_id = ${consultCitaId}::uuid
      AND i.status IN ('borrador', 'pendiente', 'en_curso')
  `;
}

function mapItem(row: Record<string, unknown>): TratamientoItemView | null {
  if (typeof row.id !== "string" || typeof row.route_code !== "string" || typeof row.label !== "string") return null;
  if (!isItemStatus(row.status) || !isPlace(row.place)) return null;
  return {
    id: row.id,
    routeCode: row.route_code,
    routeName: typeof row.route_name === "string" ? row.route_name : row.route_code,
    label: row.label,
    doseText: typeof row.dose_text === "string" && row.dose_text.trim() ? row.dose_text.trim() : null,
    frequencyText: typeof row.frequency_text === "string" && row.frequency_text.trim() ? row.frequency_text.trim() : null,
    durationText: typeof row.duration_text === "string" && row.duration_text.trim() ? row.duration_text.trim() : null,
    place: row.place,
    notes: typeof row.notes === "string" && row.notes.trim() ? row.notes.trim() : null,
    status: row.status,
    statusLabel: tratamientoItemStatusLabel(row.status),
  };
}

function mapOrden(row: Record<string, unknown>, items: TratamientoItemView[]): TratamientoOrdenView | null {
  if (typeof row.id !== "string" || typeof row.person_id !== "string" || typeof row.consult_cita_id !== "string") {
    return null;
  }
  if (row.status !== "borrador" && row.status !== "publicada") return null;
  const consultDay = typeof row.consult_day === "string" ? row.consult_day : "";
  return {
    id: row.id,
    personId: row.person_id,
    personName: typeof row.person_name === "string" && row.person_name.trim() ? row.person_name : "Sin nombre",
    consultCitaId: row.consult_cita_id,
    consultDay,
    consultDayLabel: formatDateEs(consultDay),
    consultTime: typeof row.consult_time === "string" ? row.consult_time : "",
    notes: typeof row.notes === "string" && row.notes.trim() ? row.notes.trim() : null,
    status: row.status,
    createdAt: text(row.created_at) ?? "",
    createdByStaffName:
      typeof row.created_by_staff_name === "string" && row.created_by_staff_name.trim()
        ? row.created_by_staff_name.trim()
        : null,
    items,
  };
}

const ORDEN_SELECT = `
  o.id::text AS id,
  o.person_id::text AS person_id,
  p.full_name AS person_name,
  o.consult_cita_id::text AS consult_cita_id,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS consult_day,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS consult_time,
  o.notes,
  o.status,
  o.created_at,
  staff.full_name AS created_by_staff_name
`;

async function loadItems(ids: string[]): Promise<Map<string, TratamientoItemView[]>> {
  const byOrden = new Map<string, TratamientoItemView[]>();
  if (ids.length === 0) return byOrden;
  const db = sql();
  const rows = await db.query(
    `SELECT i.orden_id::text AS orden_id,
            i.id::text AS id,
            i.route_code,
            c.name_es AS route_name,
            i.label,
            i.dose_text,
            i.frequency_text,
            i.duration_text,
            i.place,
            i.notes,
            i.status
     FROM avila.tratamiento_orden_item i
     JOIN avila.tratamiento_catalogo c ON c.code = i.route_code
     WHERE i.orden_id = ANY($1::uuid[])
     ORDER BY i.created_at, i.id`,
    [ids],
  );
  for (const row of rows) {
    const item = mapItem(row);
    const ordenId = typeof row.orden_id === "string" ? row.orden_id : "";
    if (!item || !ordenId) continue;
    const list = byOrden.get(ordenId) ?? [];
    list.push(item);
    byOrden.set(ordenId, list);
  }
  return byOrden;
}

async function listOrdenes(whereSql: string, params: string[]): Promise<TratamientoOrdenView[]> {
  const db = sql();
  const orders = await db.query(
    `SELECT ${ORDEN_SELECT}
     FROM avila.tratamiento_orden o
     JOIN avila.person p ON p.id = o.person_id
     JOIN avila.cita c ON c.id = o.consult_cita_id
     LEFT JOIN avila.app_user staff ON staff.id = o.created_by_user_id
     WHERE ${whereSql}
     ORDER BY o.created_at DESC`,
    params,
  );
  if (orders.length === 0) return [];
  const ids = orders.flatMap((row) => (typeof row.id === "string" ? [row.id] : []));
  const byOrden = await loadItems(ids);
  return orders.flatMap((row) => {
    const orden = mapOrden(row, typeof row.id === "string" ? byOrden.get(row.id) ?? [] : []);
    return orden ? [orden] : [];
  });
}

export async function listTratamientosForConsult(
  consultCitaId: string,
  opts: { includeDrafts: boolean },
): Promise<TratamientoOrdenView[]> {
  if (!isUuid(consultCitaId)) return [];
  if (opts.includeDrafts) {
    return listOrdenes("o.consult_cita_id = $1::uuid", [consultCitaId]);
  }
  return listOrdenes("o.consult_cita_id = $1::uuid AND o.status = 'publicada'", [consultCitaId]);
}

export async function listPendingTratamientoItems(): Promise<PendingTratamientoItem[]> {
  const db = sql();
  const rows = await db.query(
    `SELECT i.id::text AS id,
            p.id::text AS person_id,
            p.full_name AS person_name,
            m.full_name AS medico_name,
            cat.name_es AS route_name,
            i.label,
            i.dose_text,
            i.frequency_text,
            i.duration_text,
            i.place,
            i.status,
            o.consult_cita_id::text AS consult_cita_id,
            to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS consult_day,
            to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS consult_time
     FROM avila.tratamiento_orden_item i
     JOIN avila.tratamiento_orden o ON o.id = i.orden_id
     JOIN avila.person p ON p.id = o.person_id
     JOIN avila.medico m ON m.id = o.medico_id
     JOIN avila.cita c ON c.id = o.consult_cita_id
     JOIN avila.tratamiento_catalogo cat ON cat.code = i.route_code
     WHERE o.status = 'publicada' AND i.status IN ('pendiente', 'en_curso')
     ORDER BY p.full_name, i.created_at, i.id`,
  );
  return rows.flatMap((row) => {
    if (
      typeof row.id !== "string" ||
      typeof row.person_id !== "string" ||
      typeof row.consult_cita_id !== "string" ||
      typeof row.label !== "string" ||
      !isPlace(row.place) ||
      (row.status !== "pendiente" && row.status !== "en_curso")
    ) {
      return [];
    }
    const consultDay = typeof row.consult_day === "string" ? row.consult_day : "";
    return [
      {
        id: row.id,
        personId: row.person_id,
        personName: typeof row.person_name === "string" && row.person_name.trim() ? row.person_name : "Sin nombre",
        medicoName: typeof row.medico_name === "string" ? row.medico_name : "Médico",
        routeName: typeof row.route_name === "string" ? row.route_name : "",
        label: row.label,
        doseText: typeof row.dose_text === "string" && row.dose_text.trim() ? row.dose_text.trim() : null,
        frequencyText:
          typeof row.frequency_text === "string" && row.frequency_text.trim() ? row.frequency_text.trim() : null,
        durationText: typeof row.duration_text === "string" && row.duration_text.trim() ? row.duration_text.trim() : null,
        place: row.place,
        status: row.status,
        statusLabel: tratamientoItemStatusLabel(row.status),
        consultCitaId: row.consult_cita_id,
        consultDayLabel: formatDateEs(consultDay),
        consultTime: typeof row.consult_time === "string" ? row.consult_time : "",
      },
    ];
  });
}
