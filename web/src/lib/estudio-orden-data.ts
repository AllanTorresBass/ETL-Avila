import { isUuid } from "@/lib/client-data";
import type { CitaStatus } from "@/lib/access";
import { getCita, type CitaRow } from "@/lib/cita-data";
import { sql } from "@/lib/db";
import { formatDateEs } from "@/lib/format";

const CODE = /^[a-z][a-z0-9_]{0,63}$/;

export type OrdenWriteError = "datos" | "estado" | "vacio" | "duplicado" | "catalogo" | "permiso";

export type OrdenResultFile = {
  id: string;
  contentType: string;
  byteSize: number;
  originalName: string | null;
  createdAt: string;
};

export type OrdenItemView = {
  id: string;
  estudioTipoCode: string;
  estudioTipoName: string;
  examCode: string | null;
  examLabel: string | null;
  studyLabel: string;
  status: "pendiente" | "agendada" | "cancelada";
  statusLabel: string;
  citaId: string | null;
  citaStatus: CitaStatus | null;
  dayLabel: string | null;
  timeLabel: string | null;
  endLabel: string | null;
  slotLabel: string | null;
  files: OrdenResultFile[];
};

export type OrdenView = {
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
  items: OrdenItemView[];
};

export type PendingOrdenItem = {
  id: string;
  personId: string;
  personName: string;
  identityNumber: string | null;
  phone: string | null;
  medicoName: string;
  estudioTipoCode: string;
  estudioTipoName: string;
  examCode: string | null;
  examLabel: string | null;
  studyLabel: string;
  consultCitaId: string;
  consultDay: string;
  consultDayLabel: string;
  consultTime: string;
  needsRebook: boolean;
};

export type MedicoResultadoBlob = {
  blob_pathname: string;
  content_type: string;
  original_name: string | null;
};

export type MedicoConsult = {
  cita: CitaRow;
  ordenes: OrdenView[];
};

function text(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return value == null ? null : String(value);
}

function isItemStatus(value: unknown): value is OrdenItemView["status"] {
  return value === "pendiente" || value === "agendada" || value === "cancelada";
}

function isCitaStatus(value: unknown): value is CitaStatus {
  return (
    value === "solicitada" ||
    value === "confirmada" ||
    value === "realizada" ||
    value === "cancelada" ||
    value === "no_asistio"
  );
}

function studyLabel(tipoName: string, examLabel: string | null): string {
  return examLabel ? `${tipoName} · ${examLabel}` : tipoName;
}

export function ordenItemStatusLabel(item: {
  status: OrdenItemView["status"];
  citaStatus: CitaStatus | null;
  slotLabel: string | null;
  files: { id: string }[];
}): string {
  if (item.files.length > 0) return "Con resultado";
  if (item.status === "cancelada" || item.citaStatus === "cancelada") return "Cancelada";
  if (item.citaStatus === "realizada") return "Realizada";
  if (item.status === "agendada") return item.slotLabel ? `Agendada · ${item.slotLabel}` : "Agendada";
  return "Pendiente de agenda";
}

export function isOpenOrdenItem(item: OrdenItemView): boolean {
  if (item.status === "cancelada" || item.citaStatus === "cancelada") return false;
  if (item.files.length > 0 || item.citaStatus === "realizada") return false;
  return item.status === "pendiente" || item.status === "agendada";
}

function mapFile(row: Record<string, unknown>): OrdenResultFile | null {
  if (typeof row.id !== "string" || typeof row.content_type !== "string") return null;
  const size = Number(row.byte_size);
  return {
    id: row.id,
    contentType: row.content_type,
    byteSize: Number.isFinite(size) ? size : 0,
    originalName: typeof row.original_name === "string" && row.original_name.trim() ? row.original_name.trim() : null,
    createdAt: text(row.created_at) ?? "",
  };
}

async function catalogLabel(
  servicio: string,
  exam: string,
): Promise<{ examCode: string | null; examLabel: string | null } | null> {
  if (!CODE.test(servicio)) return null;
  const db = sql();
  const [tipo] = await db`
    SELECT t.name_es
    FROM avila.estudio_tipo t
    WHERE t.code = ${servicio}
      AND EXISTS (SELECT 1 FROM avila.estudio_catalogo c WHERE c.estudio_tipo_code = t.code)
    LIMIT 1
  `;
  if (!tipo) return null;
  const code = exam.trim();
  if (!code) return { examCode: null, examLabel: null };
  if (!CODE.test(code)) return null;
  const [row] = await db`
    SELECT name_es
    FROM avila.estudio_catalogo
    WHERE code = ${code} AND estudio_tipo_code = ${servicio}
    LIMIT 1
  `;
  if (typeof row?.name_es !== "string") return null;
  return { examCode: code, examLabel: row.name_es };
}

function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export async function createEstudioOrden(input: {
  medicoId: string;
  consultCitaId: string;
  items: { servicio: string; exam: string }[];
  notes: string;
  createdByUserId?: string | null;
}): Promise<{ error: OrdenWriteError } | { error: null; ordenId: string }> {
  if (!isUuid(input.medicoId) || !isUuid(input.consultCitaId)) return { error: "datos" };
  if (input.createdByUserId && !isUuid(input.createdByUserId)) return { error: "datos" };
  const cita = await getCita(input.consultCitaId);
  if (!cita || cita.medico_id !== input.medicoId) return { error: "permiso" };
  if (cita.status !== "confirmada" && cita.status !== "realizada") return { error: "estado" };
  if (input.items.length === 0) return { error: "vacio" };

  const resolved: { servicio: string; examCode: string | null; examLabel: string | null }[] = [];
  const seen = new Set<string>();
  for (const item of input.items) {
    const label = await catalogLabel(item.servicio, item.exam);
    if (!label) return { error: "catalogo" };
    const key = `${item.servicio}\0${label.examLabel ?? ""}`;
    if (seen.has(key)) return { error: "duplicado" };
    seen.add(key);
    resolved.push({ servicio: item.servicio, examCode: label.examCode, examLabel: label.examLabel });
  }

  const notes = input.notes.trim().slice(0, 500) || null;
  const db = sql();
  for (const item of resolved) {
    const [live] = await db`
      SELECT i.id
      FROM avila.estudio_orden_item i
      JOIN avila.estudio_orden o ON o.id = i.orden_id
      WHERE o.consult_cita_id = ${cita.id}::uuid
        AND i.estudio_tipo_code = ${item.servicio}
        AND coalesce(i.exam_label, '') = ${item.examLabel ?? ""}
        AND i.status IN ('pendiente', 'agendada')
      LIMIT 1
    `;
    if (live) return { error: "duplicado" };
  }
  const createdByUserId = input.createdByUserId ?? null;
  const [orden] = await db`
    INSERT INTO avila.estudio_orden (person_id, medico_id, consult_cita_id, notes, created_by_user_id, status, published_at)
    VALUES (
      ${cita.person_id}::uuid,
      ${input.medicoId}::uuid,
      ${cita.id}::uuid,
      ${notes},
      ${createdByUserId}::uuid,
      'publicada',
      now()
    )
    RETURNING id::text AS id
  `;
  if (typeof orden?.id !== "string") return { error: "datos" };
  try {
    for (const item of resolved) {
      await db`
        INSERT INTO avila.estudio_orden_item (orden_id, estudio_tipo_code, exam_code, exam_label)
        VALUES (${orden.id}::uuid, ${item.servicio}, ${item.examCode}, ${item.examLabel})
      `;
    }
  } catch (error) {
    await db`DELETE FROM avila.estudio_orden WHERE id = ${orden.id}::uuid`;
    if (isUniqueViolation(error)) return { error: "duplicado" };
    throw error;
  }
  return { error: null, ordenId: orden.id };
}

async function resolveOrdenItems(
  items: { servicio: string; exam: string }[],
): Promise<{ error: OrdenWriteError } | { error: null; items: { servicio: string; examCode: string | null; examLabel: string | null }[] }> {
  const resolved: { servicio: string; examCode: string | null; examLabel: string | null }[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const label = await catalogLabel(item.servicio, item.exam);
    if (!label) return { error: "catalogo" };
    const key = `${item.servicio}\0${label.examLabel ?? ""}`;
    if (seen.has(key)) return { error: "duplicado" };
    seen.add(key);
    resolved.push({ servicio: item.servicio, examCode: label.examCode, examLabel: label.examLabel });
  }
  return { error: null, items: resolved };
}

async function liveStudyDuplicate(
  consultCitaId: string,
  servicio: string,
  examLabel: string | null,
  ignoreOrdenId: string | null,
): Promise<boolean> {
  const db = sql();
  const [live] = await db`
    SELECT i.id
    FROM avila.estudio_orden_item i
    JOIN avila.estudio_orden o ON o.id = i.orden_id
    WHERE o.consult_cita_id = ${consultCitaId}::uuid
      AND i.estudio_tipo_code = ${servicio}
      AND coalesce(i.exam_label, '') = ${examLabel ?? ""}
      AND i.status IN ('pendiente', 'agendada')
      AND (${ignoreOrdenId}::uuid IS NULL OR o.id <> ${ignoreOrdenId}::uuid)
    LIMIT 1
  `;
  return Boolean(live);
}

async function replaceDraftStudyItems(
  ordenId: string,
  items: { servicio: string; examCode: string | null; examLabel: string | null }[],
): Promise<OrdenWriteError | null> {
  const db = sql();
  await db`DELETE FROM avila.estudio_orden_item WHERE orden_id = ${ordenId}::uuid`;
  try {
    for (const item of items) {
      await db`
        INSERT INTO avila.estudio_orden_item (orden_id, estudio_tipo_code, exam_code, exam_label)
        VALUES (${ordenId}::uuid, ${item.servicio}, ${item.examCode}, ${item.examLabel})
      `;
    }
  } catch (error) {
    if (isUniqueViolation(error)) return "duplicado";
    throw error;
  }
  return null;
}

export async function saveEstudioOrdenDraft(input: {
  medicoId: string;
  consultCitaId: string;
  items: { servicio: string; exam: string }[];
  notes: string;
  createdByUserId?: string | null;
}): Promise<{ error: OrdenWriteError } | { error: null; ordenId: string | null }> {
  if (!isUuid(input.medicoId) || !isUuid(input.consultCitaId)) return { error: "datos" };
  if (input.createdByUserId && !isUuid(input.createdByUserId)) return { error: "datos" };
  const cita = await getCita(input.consultCitaId);
  if (!cita || cita.medico_id !== input.medicoId) return { error: "permiso" };
  if (cita.status !== "confirmada" && cita.status !== "realizada") return { error: "estado" };

  const resolved = await resolveOrdenItems(input.items);
  if (resolved.error || !("items" in resolved)) return { error: resolved.error ?? "datos" };

  const db = sql();
  const [existing] = await db`
    SELECT id::text AS id
    FROM avila.estudio_orden
    WHERE consult_cita_id = ${cita.id}::uuid AND status = 'borrador'
    LIMIT 1
  `;
  const draftId = typeof existing?.id === "string" ? existing.id : null;

  for (const item of resolved.items) {
    if (await liveStudyDuplicate(cita.id, item.servicio, item.examLabel, draftId)) return { error: "duplicado" };
  }

  if (resolved.items.length === 0) {
    if (draftId) await db`DELETE FROM avila.estudio_orden WHERE id = ${draftId}::uuid AND status = 'borrador'`;
    return { error: null, ordenId: null };
  }

  const notes = input.notes.trim().slice(0, 500) || null;
  const createdByUserId = input.createdByUserId ?? null;
  let ordenId = draftId;
  if (!ordenId) {
    const [created] = await db`
      INSERT INTO avila.estudio_orden (person_id, medico_id, consult_cita_id, notes, created_by_user_id, status)
      VALUES (
        ${cita.person_id}::uuid,
        ${input.medicoId}::uuid,
        ${cita.id}::uuid,
        ${notes},
        ${createdByUserId}::uuid,
        'borrador'
      )
      RETURNING id::text AS id
    `;
    if (typeof created?.id !== "string") return { error: "datos" };
    ordenId = created.id;
  } else {
    await db`
      UPDATE avila.estudio_orden
      SET notes = ${notes}, created_by_user_id = ${createdByUserId}::uuid
      WHERE id = ${ordenId}::uuid AND status = 'borrador'
    `;
  }

  const replaceError = await replaceDraftStudyItems(ordenId, resolved.items);
  if (replaceError) return { error: replaceError };
  return { error: null, ordenId };
}

export async function publishEstudioOrden(input: {
  medicoId: string;
  consultCitaId: string;
  items: { servicio: string; exam: string }[];
  notes: string;
  createdByUserId?: string | null;
}): Promise<{ error: OrdenWriteError } | { error: null; ordenId: string }> {
  const saved = await saveEstudioOrdenDraft(input);
  if (saved.error) return { error: saved.error };
  if (!saved.ordenId) return { error: "vacio" };
  const db = sql();
  await db`
    UPDATE avila.estudio_orden
    SET status = 'publicada', published_at = now()
    WHERE id = ${saved.ordenId}::uuid AND status = 'borrador'
  `;
  return { error: null, ordenId: saved.ordenId };
}

export async function cancelEstudioOrdenItem(input: {
  medicoId: string;
  itemId: string;
}): Promise<{ error: OrdenWriteError } | { error: null; consultCitaId: string }> {
  if (!isUuid(input.medicoId) || !isUuid(input.itemId)) return { error: "datos" };
  const db = sql();
  const [row] = await db`
    SELECT i.status, o.medico_id::text AS medico_id, o.status AS orden_status, o.consult_cita_id::text AS consult_cita_id
    FROM avila.estudio_orden_item i
    JOIN avila.estudio_orden o ON o.id = i.orden_id
    WHERE i.id = ${input.itemId}::uuid
    LIMIT 1
  `;
  if (!row || row.medico_id !== input.medicoId) return { error: "permiso" };
  if (row.orden_status !== "publicada" || row.status !== "pendiente") return { error: "estado" };
  await db`
    UPDATE avila.estudio_orden_item
    SET status = 'cancelada', updated_at = now()
    WHERE id = ${input.itemId}::uuid AND status = 'pendiente'
  `;
  return { error: null, consultCitaId: typeof row.consult_cita_id === "string" ? row.consult_cita_id : "" };
}

export async function cancelOpenStudyItemsForConsult(consultCitaId: string): Promise<void> {
  if (!isUuid(consultCitaId)) return;
  const db = sql();
  await db`
    UPDATE avila.estudio_orden_item AS i
    SET status = 'cancelada', cita_id = NULL, updated_at = now()
    FROM avila.estudio_orden AS o
    WHERE i.orden_id = o.id
      AND o.consult_cita_id = ${consultCitaId}::uuid
      AND i.status IN ('pendiente', 'agendada')
  `;
}

async function attachFiles(items: OrdenItemView[]): Promise<OrdenItemView[]> {
  const citaIds = items.map((item) => item.citaId).filter((id): id is string => Boolean(id));
  if (citaIds.length === 0) return items;
  const db = sql();
  const rows = await db.query(
    `SELECT r.cita_id::text AS cita_id,
            a.id::text AS id,
            a.content_type,
            a.byte_size,
            a.original_name,
            a.created_at
     FROM avila.estudio_resultado r
     JOIN avila.estudio_resultado_archivo a ON a.resultado_id = r.id
     WHERE r.cita_id = ANY($1::uuid[])
     ORDER BY a.created_at, a.id`,
    [citaIds],
  );
  const byCita = new Map<string, OrdenResultFile[]>();
  for (const row of rows) {
    const citaId = typeof row.cita_id === "string" ? row.cita_id : "";
    const file = mapFile(row);
    if (!citaId || !file) continue;
    const list = byCita.get(citaId) ?? [];
    list.push(file);
    byCita.set(citaId, list);
  }
  return items.map((item) => {
    const files = item.citaId ? byCita.get(item.citaId) ?? [] : [];
    const next = { ...item, files };
    return { ...next, statusLabel: ordenItemStatusLabel(next) };
  });
}

function mapItem(row: Record<string, unknown>): OrdenItemView | null {
  if (typeof row.id !== "string" || typeof row.estudio_tipo_code !== "string" || !isItemStatus(row.status)) return null;
  const examLabel = typeof row.exam_label === "string" && row.exam_label ? row.exam_label : null;
  const tipoName = typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : row.estudio_tipo_code;
  const dayLabel = typeof row.day_label === "string" ? row.day_label : null;
  const timeLabel = typeof row.time_label === "string" ? row.time_label : null;
  const slotLabel = dayLabel && timeLabel ? `${formatDateEs(dayLabel)} · ${timeLabel}` : null;
  const citaStatus = isCitaStatus(row.cita_status) ? row.cita_status : null;
  const item: OrdenItemView = {
    id: row.id,
    estudioTipoCode: row.estudio_tipo_code,
    estudioTipoName: tipoName,
    examCode: typeof row.exam_code === "string" ? row.exam_code : null,
    examLabel,
    studyLabel: studyLabel(tipoName, examLabel),
    status: row.status,
    statusLabel: "",
    citaId: typeof row.cita_id === "string" ? row.cita_id : null,
    citaStatus,
    dayLabel,
    timeLabel,
    endLabel: typeof row.end_label === "string" ? row.end_label : null,
    slotLabel,
    files: [],
  };
  return { ...item, statusLabel: ordenItemStatusLabel(item) };
}

const ITEM_SELECT = `
  i.id::text AS id,
  i.estudio_tipo_code,
  t.name_es AS estudio_tipo_name,
  i.exam_code,
  i.exam_label,
  i.status,
  i.cita_id::text AS cita_id,
  c.status AS cita_status,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day_label,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS time_label,
  to_char(c.ends_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS end_label
`;

function mapOrden(row: Record<string, unknown>, items: OrdenItemView[]): OrdenView | null {
  if (typeof row.id !== "string" || typeof row.person_id !== "string" || typeof row.consult_cita_id !== "string") {
    return null;
  }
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
    status: row.status === "borrador" ? "borrador" : "publicada",
    createdAt: text(row.created_at) ?? "",
    createdByStaffName:
      typeof row.created_by_staff_name === "string" && row.created_by_staff_name.trim()
        ? row.created_by_staff_name.trim()
        : null,
    items,
  };
}

async function loadItemsForOrdenes(ids: string[]): Promise<Map<string, OrdenItemView[]>> {
  const byOrden = new Map<string, OrdenItemView[]>();
  if (ids.length === 0) return byOrden;
  const db = sql();
  const itemRows = await db.query(
    `SELECT i.orden_id::text AS orden_id, ${ITEM_SELECT}
     FROM avila.estudio_orden_item i
     JOIN avila.estudio_tipo t ON t.code = i.estudio_tipo_code
     LEFT JOIN avila.cita c ON c.id = i.cita_id
     WHERE i.orden_id = ANY($1::uuid[])
     ORDER BY i.created_at, i.id`,
    [ids],
  );
  const mapped = itemRows.flatMap((row) => {
    const item = mapItem(row);
    return item ? [{ ordenId: typeof row.orden_id === "string" ? row.orden_id : "", item }] : [];
  });
  const withFiles = await attachFiles(mapped.map((entry) => entry.item));
  const byId = new Map(withFiles.map((item) => [item.id, item]));
  for (const entry of mapped) {
    const item = byId.get(entry.item.id);
    if (!entry.ordenId || !item) continue;
    const list = byOrden.get(entry.ordenId) ?? [];
    list.push(item);
    byOrden.set(entry.ordenId, list);
  }
  return byOrden;
}

export async function listOrdenesForMedico(medicoId: string): Promise<OrdenView[]> {
  if (!isUuid(medicoId)) return [];
  const db = sql();
  const orders = await db`
    SELECT o.id::text AS id,
           o.person_id::text AS person_id,
           p.full_name AS person_name,
           o.consult_cita_id::text AS consult_cita_id,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS consult_day,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS consult_time,
           o.notes,
           o.status,
           o.created_at,
           staff.full_name AS created_by_staff_name
    FROM avila.estudio_orden o
    JOIN avila.person p ON p.id = o.person_id
    JOIN avila.cita c ON c.id = o.consult_cita_id
    LEFT JOIN avila.app_user staff ON staff.id = o.created_by_user_id
    WHERE o.medico_id = ${medicoId}::uuid
    ORDER BY o.created_at DESC
  `;
  if (orders.length === 0) return [];
  const ids = orders.flatMap((row) => (typeof row.id === "string" ? [row.id] : []));
  const byOrden = await loadItemsForOrdenes(ids);
  return orders.flatMap((row) => {
    const orden = mapOrden(row, typeof row.id === "string" ? byOrden.get(row.id) ?? [] : []);
    return orden ? [orden] : [];
  });
}

export async function listOrdenesForConsult(medicoId: string, consultCitaId: string): Promise<OrdenView[]> {
  const all = await listOrdenesForMedico(medicoId);
  return all.filter((orden) => orden.consultCitaId === consultCitaId);
}

export async function listPublishedOrdenesForConsult(consultCitaId: string): Promise<OrdenView[]> {
  if (!isUuid(consultCitaId)) return [];
  const db = sql();
  const orders = await db`
    SELECT o.id::text AS id,
           o.person_id::text AS person_id,
           p.full_name AS person_name,
           o.consult_cita_id::text AS consult_cita_id,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS consult_day,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS consult_time,
           o.notes,
           o.status,
           o.created_at,
           staff.full_name AS created_by_staff_name
    FROM avila.estudio_orden o
    JOIN avila.person p ON p.id = o.person_id
    JOIN avila.cita c ON c.id = o.consult_cita_id
    LEFT JOIN avila.app_user staff ON staff.id = o.created_by_user_id
    WHERE o.consult_cita_id = ${consultCitaId}::uuid
      AND o.status = 'publicada'
    ORDER BY o.created_at DESC
  `;
  if (orders.length === 0) return [];
  const ids = orders.flatMap((row) => (typeof row.id === "string" ? [row.id] : []));
  const byOrden = await loadItemsForOrdenes(ids);
  return orders.flatMap((row) => {
    const orden = mapOrden(row, typeof row.id === "string" ? byOrden.get(row.id) ?? [] : []);
    return orden ? [orden] : [];
  });
}

export async function getMedicoConsult(medicoId: string, citaId: string): Promise<MedicoConsult | null> {
  if (!isUuid(medicoId) || !isUuid(citaId)) return null;
  const cita = await getCita(citaId);
  if (!cita || cita.medico_id !== medicoId) return null;
  const ordenes = await listOrdenesForConsult(medicoId, citaId);
  return { cita, ordenes };
}

function mapPending(row: Record<string, unknown>): PendingOrdenItem | null {
  if (
    typeof row.id !== "string" ||
    typeof row.person_id !== "string" ||
    typeof row.estudio_tipo_code !== "string" ||
    typeof row.consult_cita_id !== "string"
  ) {
    return null;
  }
  const examLabel = typeof row.exam_label === "string" && row.exam_label ? row.exam_label : null;
  const tipoName = typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : row.estudio_tipo_code;
  const consultDay = typeof row.consult_day === "string" ? row.consult_day : "";
  return {
    id: row.id,
    personId: row.person_id,
    personName: typeof row.person_name === "string" && row.person_name.trim() ? row.person_name : "Sin nombre",
    identityNumber: typeof row.identity_number === "string" ? row.identity_number : null,
    phone: typeof row.phone === "string" ? row.phone : null,
    medicoName: typeof row.medico_name === "string" ? row.medico_name : "Médico",
    estudioTipoCode: row.estudio_tipo_code,
    estudioTipoName: tipoName,
    examCode: typeof row.exam_code === "string" ? row.exam_code : null,
    examLabel,
    studyLabel: studyLabel(tipoName, examLabel),
    consultCitaId: row.consult_cita_id,
    consultDay,
    consultDayLabel: formatDateEs(consultDay),
    consultTime: typeof row.consult_time === "string" ? row.consult_time : "",
    needsRebook: row.needs_rebook === true || row.needs_rebook === "t" || row.needs_rebook === "true",
  };
}

const PENDING_SELECT = `
  i.id::text AS id,
  p.id::text AS person_id,
  p.full_name AS person_name,
  p.identity_number,
  p.phone,
  m.full_name AS medico_name,
  i.estudio_tipo_code,
  t.name_es AS estudio_tipo_name,
  i.exam_code,
  i.exam_label,
  o.consult_cita_id::text AS consult_cita_id,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS consult_day,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS consult_time,
  EXISTS (
    SELECT 1
    FROM avila.cita cx
    WHERE cx.person_id = o.person_id
      AND cx.estudio_tipo_code = i.estudio_tipo_code
      AND coalesce(cx.exam_label, '') = coalesce(i.exam_label, '')
      AND cx.status = 'cancelada'
  ) AS needs_rebook
`;

export async function listPendingOrdenItems(): Promise<PendingOrdenItem[]> {
  const db = sql();
  const rows = await db.query(
    `SELECT ${PENDING_SELECT}
     FROM avila.estudio_orden_item i
     JOIN avila.estudio_orden o ON o.id = i.orden_id
     JOIN avila.person p ON p.id = o.person_id
     JOIN avila.medico m ON m.id = o.medico_id
     JOIN avila.cita c ON c.id = o.consult_cita_id
     JOIN avila.estudio_tipo t ON t.code = i.estudio_tipo_code
     WHERE i.status = 'pendiente' AND o.status = 'publicada'
     ORDER BY p.full_name, i.created_at, i.id`,
  );
  return rows.flatMap((row) => {
    const item = mapPending(row);
    return item ? [item] : [];
  });
}

export async function getPendingOrdenItem(itemId: string): Promise<PendingOrdenItem | null> {
  if (!isUuid(itemId)) return null;
  const db = sql();
  const rows = await db.query(
    `SELECT ${PENDING_SELECT}
     FROM avila.estudio_orden_item i
     JOIN avila.estudio_orden o ON o.id = i.orden_id
     JOIN avila.person p ON p.id = o.person_id
     JOIN avila.medico m ON m.id = o.medico_id
     JOIN avila.cita c ON c.id = o.consult_cita_id
     JOIN avila.estudio_tipo t ON t.code = i.estudio_tipo_code
     WHERE i.id = $1::uuid AND i.status = 'pendiente' AND o.status = 'publicada'
     LIMIT 1`,
    [itemId],
  );
  const row = rows[0];
  return row ? mapPending(row) : null;
}

export async function attachOrdenItemToCita(itemId: string, citaId: string): Promise<{ error: OrdenWriteError } | { error: null }> {
  if (!isUuid(itemId) || !isUuid(citaId)) return { error: "datos" };
  const cita = await getCita(citaId);
  if (!cita || !cita.estudio_tipo_code) return { error: "datos" };
  const db = sql();
  const [item] = await db`
    SELECT i.id::text AS id, i.estudio_tipo_code, i.exam_label, o.person_id::text AS person_id
    FROM avila.estudio_orden_item i
    JOIN avila.estudio_orden o ON o.id = i.orden_id
    WHERE i.id = ${itemId}::uuid AND i.status = 'pendiente' AND o.status = 'publicada'
    LIMIT 1
  `;
  if (!item || typeof item.estudio_tipo_code !== "string") return { error: "datos" };
  if (item.person_id !== cita.person_id || item.estudio_tipo_code !== cita.estudio_tipo_code) return { error: "datos" };
  const expected = typeof item.exam_label === "string" && item.exam_label ? item.exam_label : null;
  const actual = cita.exam_label || null;
  if (expected !== actual) return { error: "datos" };
  await db`
    UPDATE avila.estudio_orden_item
    SET cita_id = ${citaId}::uuid, status = 'agendada', updated_at = now()
    WHERE id = ${itemId}::uuid AND status = 'pendiente'
  `;
  return { error: null };
}

/** A cancelled study cita goes back to the reception queue. */
export async function releaseOrdenItemForCita(citaId: string): Promise<void> {
  if (!isUuid(citaId)) return;
  const db = sql();
  await db`
    UPDATE avila.estudio_orden_item
    SET status = 'pendiente', cita_id = NULL, updated_at = now()
    WHERE cita_id = ${citaId}::uuid AND status = 'agendada'
  `;
}

export async function getMedicoOrdenResultadoBlob(medicoId: string, fileId: string): Promise<MedicoResultadoBlob | null> {
  if (!isUuid(medicoId) || !isUuid(fileId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT a.blob_pathname, a.content_type, a.original_name
    FROM avila.estudio_resultado_archivo a
    JOIN avila.estudio_resultado r ON r.id = a.resultado_id
    JOIN avila.estudio_orden_item i ON i.cita_id = r.cita_id
    JOIN avila.estudio_orden o ON o.id = i.orden_id
    WHERE a.id = ${fileId}::uuid
      AND o.medico_id = ${medicoId}::uuid
    LIMIT 1
  `;
  if (!row || typeof row.blob_pathname !== "string" || typeof row.content_type !== "string") return null;
  return {
    blob_pathname: row.blob_pathname,
    content_type: row.content_type,
    original_name: typeof row.original_name === "string" && row.original_name.trim() ? row.original_name.trim() : null,
  };
}
