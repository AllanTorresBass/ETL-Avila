import { isUuid } from "@/lib/client-data";
import { getCita, type CitaRow } from "@/lib/cita-data";
import { sql } from "@/lib/db";
import {
  listOrdenesForConsult,
  listPublishedOrdenesForConsult,
  type OrdenView,
} from "@/lib/estudio-orden-data";
import {
  listTratamientoCatalog,
  listTratamientosForConsult,
  type TratamientoOrdenView,
  type TratamientoRoute,
} from "@/lib/tratamiento-orden-data";

export type CareWriteError = "datos" | "estado" | "vacio" | "duplicado" | "catalogo" | "permiso";

export type IndicacionView = {
  id: string;
  body: string;
  warningSigns: string | null;
  followUp: string | null;
  status: "borrador" | "publicada" | "reemplazada";
  publishedAt: string | null;
  createdByStaffName: string | null;
};

export type ConsultCareWorkspace = {
  cita: CitaRow;
  canWrite: boolean;
  indicacionDraft: IndicacionView | null;
  indicacionPublished: IndicacionView | null;
  tratamientoCatalog: TratamientoRoute[];
  tratamientoDraft: TratamientoOrdenView | null;
  tratamientosPublished: TratamientoOrdenView[];
  estudioDraft: OrdenView | null;
  estudiosPublished: OrdenView[];
};

export type PublishedConsultCare = {
  indicacion: IndicacionView | null;
  tratamientos: TratamientoOrdenView[];
  estudios: OrdenView[];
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

function isIndicacionStatus(value: unknown): value is IndicacionView["status"] {
  return value === "borrador" || value === "publicada" || value === "reemplazada";
}

function mapIndicacion(row: Record<string, unknown>): IndicacionView | null {
  if (typeof row.id !== "string" || !isIndicacionStatus(row.status)) return null;
  return {
    id: row.id,
    body: typeof row.body === "string" ? row.body : "",
    warningSigns: typeof row.warning_signs === "string" && row.warning_signs.trim() ? row.warning_signs.trim() : null,
    followUp: typeof row.follow_up === "string" && row.follow_up.trim() ? row.follow_up.trim() : null,
    status: row.status,
    publishedAt: text(row.published_at),
    createdByStaffName:
      typeof row.created_by_staff_name === "string" && row.created_by_staff_name.trim()
        ? row.created_by_staff_name.trim()
        : null,
  };
}

async function loadIndicaciones(consultCitaId: string, includeDrafts: boolean): Promise<IndicacionView[]> {
  const db = sql();
  const rows = includeDrafts
    ? await db`
        SELECT i.id::text AS id, i.body, i.warning_signs, i.follow_up, i.status, i.published_at,
               staff.full_name AS created_by_staff_name
        FROM avila.consult_indicacion i
        LEFT JOIN avila.app_user staff ON staff.id = i.created_by_user_id
        WHERE i.consult_cita_id = ${consultCitaId}::uuid
          AND i.status IN ('borrador', 'publicada')
        ORDER BY i.updated_at DESC
      `
    : await db`
        SELECT i.id::text AS id, i.body, i.warning_signs, i.follow_up, i.status, i.published_at,
               staff.full_name AS created_by_staff_name
        FROM avila.consult_indicacion i
        LEFT JOIN avila.app_user staff ON staff.id = i.created_by_user_id
        WHERE i.consult_cita_id = ${consultCitaId}::uuid
          AND i.status = 'publicada'
        LIMIT 1
      `;
  return rows.flatMap((row) => {
    const mapped = mapIndicacion(row);
    return mapped ? [mapped] : [];
  });
}

async function writableConsult(medicoId: string, consultCitaId: string) {
  if (!isUuid(medicoId) || !isUuid(consultCitaId)) return { error: "datos" as const };
  const cita = await getCita(consultCitaId);
  if (!cita || cita.medico_id !== medicoId) return { error: "permiso" as const };
  if (cita.status !== "confirmada" && cita.status !== "realizada") return { error: "estado" as const };
  return { error: null, cita };
}

export async function saveIndicacionDraft(input: {
  medicoId: string;
  consultCitaId: string;
  body: string;
  warningSigns: string;
  followUp: string;
  createdByUserId?: string | null;
}): Promise<{ error: CareWriteError } | { error: null }> {
  if (input.createdByUserId && !isUuid(input.createdByUserId)) return { error: "datos" };
  const gate = await writableConsult(input.medicoId, input.consultCitaId);
  if (gate.error || !("cita" in gate) || !gate.cita) return { error: gate.error ?? "datos" };
  const cita = gate.cita;
  const body = input.body.trim().slice(0, 4000);
  const warningSigns = clip(input.warningSigns, 2000);
  const followUp = clip(input.followUp, 2000);
  const createdByUserId = input.createdByUserId ?? null;
  const db = sql();

  if (!body && !warningSigns && !followUp) {
    await db`
      DELETE FROM avila.consult_indicacion
      WHERE consult_cita_id = ${cita.id}::uuid AND status = 'borrador'
    `;
    return { error: null };
  }

  const [existing] = await db`
    SELECT id::text AS id
    FROM avila.consult_indicacion
    WHERE consult_cita_id = ${cita.id}::uuid AND status = 'borrador'
    LIMIT 1
  `;
  if (typeof existing?.id === "string") {
    await db`
      UPDATE avila.consult_indicacion
      SET body = ${body},
          warning_signs = ${warningSigns},
          follow_up = ${followUp},
          created_by_user_id = ${createdByUserId}::uuid,
          updated_at = now()
      WHERE id = ${existing.id}::uuid AND status = 'borrador'
    `;
    return { error: null };
  }

  await db`
    INSERT INTO avila.consult_indicacion (
      consult_cita_id, person_id, medico_id, body, warning_signs, follow_up, status, created_by_user_id
    )
    VALUES (
      ${cita.id}::uuid,
      ${cita.person_id}::uuid,
      ${input.medicoId}::uuid,
      ${body},
      ${warningSigns},
      ${followUp},
      'borrador',
      ${createdByUserId}::uuid
    )
  `;
  return { error: null };
}

export async function publishIndicacion(input: {
  medicoId: string;
  consultCitaId: string;
  body: string;
  warningSigns: string;
  followUp: string;
  createdByUserId?: string | null;
}): Promise<{ error: CareWriteError } | { error: null }> {
  const body = input.body.trim();
  if (!body) return { error: "vacio" };
  const saved = await saveIndicacionDraft(input);
  if (saved.error) return saved;
  const db = sql();
  await db`
    UPDATE avila.consult_indicacion
    SET status = 'reemplazada', updated_at = now()
    WHERE consult_cita_id = ${input.consultCitaId}::uuid AND status = 'publicada'
  `;
  const [draft] = await db`
    UPDATE avila.consult_indicacion
    SET status = 'publicada', published_at = now(), updated_at = now()
    WHERE consult_cita_id = ${input.consultCitaId}::uuid AND status = 'borrador'
    RETURNING id
  `;
  if (!draft) return { error: "vacio" };
  return { error: null };
}

export async function getMedicoConsultWorkspace(
  medicoId: string,
  citaId: string,
): Promise<ConsultCareWorkspace | null> {
  if (!isUuid(medicoId) || !isUuid(citaId)) return null;
  const cita = await getCita(citaId);
  if (!cita || cita.medico_id !== medicoId) return null;

  const [indicaciones, catalog, tratamientos, ordenes] = await Promise.all([
    loadIndicaciones(cita.id, true),
    listTratamientoCatalog(),
    listTratamientosForConsult(cita.id, { includeDrafts: true }),
    listOrdenesForConsult(medicoId, cita.id),
  ]);

  return {
    cita,
    canWrite: cita.status === "confirmada" || cita.status === "realizada",
    indicacionDraft: indicaciones.find((row) => row.status === "borrador") ?? null,
    indicacionPublished: indicaciones.find((row) => row.status === "publicada") ?? null,
    tratamientoCatalog: catalog,
    tratamientoDraft: tratamientos.find((row) => row.status === "borrador") ?? null,
    tratamientosPublished: tratamientos.filter((row) => row.status === "publicada"),
    estudioDraft: ordenes.find((row) => row.status === "borrador") ?? null,
    estudiosPublished: ordenes.filter((row) => row.status === "publicada"),
  };
}

export async function getPublishedConsultCare(consultCitaId: string): Promise<PublishedConsultCare | null> {
  if (!isUuid(consultCitaId)) return null;
  const cita = await getCita(consultCitaId);
  if (!cita) return null;
  const [indicaciones, tratamientos, estudios] = await Promise.all([
    loadIndicaciones(consultCitaId, false),
    listTratamientosForConsult(consultCitaId, { includeDrafts: false }),
    listPublishedOrdenesForConsult(consultCitaId),
  ]);
  return {
    indicacion: indicaciones[0] ?? null,
    tratamientos,
    estudios,
  };
}

export async function getPublishedConsultCareForPerson(
  personId: string,
  consultCitaId: string,
): Promise<PublishedConsultCare | null> {
  if (!isUuid(personId) || !isUuid(consultCitaId)) return null;
  const cita = await getCita(consultCitaId);
  if (!cita || cita.person_id !== personId) return null;
  return getPublishedConsultCare(consultCitaId);
}

export type PublishedConsultRef = {
  id: string;
  dayLabel: string;
  medicoName: string | null;
};

/** Parent consult for a study appointment, only when the published order belongs to this person. */
export async function findPublishedConsultForStudyCita(
  personId: string,
  studyCitaId: string,
): Promise<PublishedConsultRef | null> {
  if (!isUuid(personId) || !isUuid(studyCitaId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT o.consult_cita_id::text AS consult_cita_id
    FROM avila.estudio_orden_item i
    JOIN avila.estudio_orden o ON o.id = i.orden_id
    JOIN avila.cita study ON study.id = i.cita_id
    JOIN avila.cita consult ON consult.id = o.consult_cita_id
    WHERE i.cita_id = ${studyCitaId}::uuid
      AND o.person_id = ${personId}::uuid
      AND study.person_id = ${personId}::uuid
      AND consult.person_id = ${personId}::uuid
      AND o.status = 'publicada'
    LIMIT 1
  `;
  if (typeof row?.consult_cita_id !== "string") return null;
  const consult = await getCita(row.consult_cita_id);
  if (!consult || consult.person_id !== personId) return null;
  return { id: consult.id, dayLabel: consult.day_label, medicoName: consult.medico_name };
}

/** Consult citas with a published plan, plus study citas linked to that published order. */
export async function listPublishedPlanCitaIds(personId: string): Promise<string[]> {
  if (!isUuid(personId)) return [];
  const db = sql();
  const rows = await db`
    SELECT c.id::text AS id
    FROM avila.cita c
    WHERE c.person_id = ${personId}::uuid
      AND (
        (
          c.medico_id IS NOT NULL
          AND (
            EXISTS (
              SELECT 1
              FROM avila.consult_indicacion i
              WHERE i.consult_cita_id = c.id AND i.status = 'publicada'
            )
            OR EXISTS (
              SELECT 1
              FROM avila.tratamiento_orden t
              WHERE t.consult_cita_id = c.id AND t.status = 'publicada'
            )
            OR EXISTS (
              SELECT 1
              FROM avila.estudio_orden o
              WHERE o.consult_cita_id = c.id AND o.status = 'publicada'
            )
          )
        )
        OR EXISTS (
          SELECT 1
          FROM avila.estudio_orden_item i
          JOIN avila.estudio_orden o ON o.id = i.orden_id
          WHERE i.cita_id = c.id
            AND o.person_id = ${personId}::uuid
            AND o.status = 'publicada'
        )
      )
  `;
  return rows.flatMap((row) => (typeof row.id === "string" ? [row.id] : []));
}
