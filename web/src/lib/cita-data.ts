import { randomUUID } from "node:crypto";
import {
  canMoveCitaStatus,
  type CitaStatus,
} from "@/lib/access";
import { sql } from "@/lib/db";
import { likePiece, personSearchPlan } from "@/lib/person-fold";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^\d{2}:\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const CITA_STATUS_LABELS: Record<CitaStatus, string> = {
  solicitada: "Solicitada",
  confirmada: "Confirmada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
};

export const CITA_PLACE_LABELS = {
  hogar: "En el Hogar",
  consultorio: "En Consultorio",
} as const;

export type CitaPlace = keyof typeof CITA_PLACE_LABELS;

export type CitaWriteError = "nombre" | "horario" | "asignacion" | "solape" | "persona" | "estado" | "enlace" | "datos";

export type PersonMatch = {
  id: string;
  full_name: string | null;
  identity_number: string | null;
  phone: string | null;
};

export type CitaRow = {
  id: string;
  person_id: string;
  person_name: string;
  starts_at: string;
  ends_at: string;
  time_label: string;
  end_label: string;
  day_label: string;
  place: CitaPlace;
  status: CitaStatus;
  medico_id: string | null;
  medico_name: string | null;
  estudio_tipo_code: string | null;
  estudio_tipo_name: string | null;
  exam_label: string | null;
  assignee_key: string;
  assignee_label: string;
};

export type DayCounts = {
  active: number;
  confirmadas: number;
  solicitadas: number;
};

export type MedicoOption = { id: string; label: string };
export type ServicioOption = { code: string; label: string };

type WriteResult = { error: CitaWriteError; time?: string } | { error: null; id: string; day: string };

function isStatus(value: unknown): value is CitaStatus {
  return value === "solicitada" || value === "confirmada" || value === "realizada" || value === "cancelada" || value === "no_asistio";
}

function isPlace(value: unknown): value is CitaPlace {
  return value === "hogar" || value === "consultorio";
}

function isRealDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function todayInCaracas(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Caracas",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function parseCitaDay(value: string | undefined): string {
  const day = value?.trim() ?? "";
  return isRealDay(day) ? day : todayInCaracas();
}

function text(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return null;
}

function mapRow(row: Record<string, unknown>): CitaRow | null {
  const startsAt = text(row.starts_at);
  const endsAt = text(row.ends_at);
  if (
    typeof row.id !== "string" ||
    typeof row.person_id !== "string" ||
    !startsAt ||
    !endsAt ||
    typeof row.time_label !== "string" ||
    typeof row.end_label !== "string" ||
    typeof row.day_label !== "string" ||
    !isPlace(row.place) ||
    !isStatus(row.status)
  ) {
    return null;
  }
  const medicoName = typeof row.medico_name === "string" ? row.medico_name : null;
  const servicioName = typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : null;
  const medicoId = typeof row.medico_id === "string" ? row.medico_id : null;
  const servicio = typeof row.estudio_tipo_code === "string" ? row.estudio_tipo_code : null;
  return {
    id: row.id,
    person_id: row.person_id,
    person_name: typeof row.person_name === "string" && row.person_name.trim() ? row.person_name : "Sin nombre",
    starts_at: startsAt,
    ends_at: endsAt,
    time_label: row.time_label,
    end_label: row.end_label,
    day_label: row.day_label,
    place: row.place,
    status: row.status,
    medico_id: medicoId,
    medico_name: medicoName,
    estudio_tipo_code: servicio,
    estudio_tipo_name: servicioName,
    exam_label: typeof row.exam_label === "string" ? row.exam_label : null,
    assignee_key: medicoId ? `medico:${medicoId}` : `servicio:${servicio ?? ""}`,
    assignee_label: medicoName ?? servicioName ?? "Sin asignar",
  };
}

const CITA_SELECT = `
  c.id::text AS id,
  c.person_id::text AS person_id,
  p.full_name AS person_name,
  c.starts_at::text AS starts_at,
  c.ends_at::text AS ends_at,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS time_label,
  to_char(c.ends_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS end_label,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day_label,
  c.place,
  c.status,
  c.medico_id::text AS medico_id,
  m.full_name AS medico_name,
  c.estudio_tipo_code,
  t.name_es AS estudio_tipo_name,
  c.exam_label
`;

export async function listCitasForDay(day: string): Promise<{ rows: CitaRow[]; counts: DayCounts }> {
  const db = sql();
  const rows = await db.query(
    `SELECT ${CITA_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     LEFT JOIN avila.medico m ON m.id = c.medico_id
     LEFT JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.starts_at >= ($1::date::timestamp AT TIME ZONE 'America/Caracas')
       AND c.starts_at < (($1::date + 1)::timestamp AT TIME ZONE 'America/Caracas')
     ORDER BY c.starts_at, p.full_name`,
    [day],
  );
  const mapped = rows.flatMap((row) => {
    const cita = mapRow(row);
    return cita ? [cita] : [];
  });
  const counted = mapped.filter((row) => row.status !== "cancelada");
  return {
    rows: mapped,
    counts: {
      active: counted.length,
      confirmadas: counted.filter((row) => row.status === "confirmada").length,
      solicitadas: counted.filter((row) => row.status === "solicitada").length,
    },
  };
}

export async function listCitasForPerson(personId: string): Promise<CitaRow[]> {
  if (!UUID.test(personId)) return [];
  const db = sql();
  const rows = await db.query(
    `SELECT ${CITA_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     LEFT JOIN avila.medico m ON m.id = c.medico_id
     LEFT JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.person_id = $1::uuid
     ORDER BY c.starts_at DESC`,
    [personId],
  );
  return rows.flatMap((row) => {
    const cita = mapRow(row);
    return cita ? [cita] : [];
  });
}

export function orderCitasForDossier(rows: CitaRow[], now = new Date()): CitaRow[] {
  const instant = now.getTime();
  const upcoming = rows
    .filter((row) => Date.parse(row.starts_at) >= instant)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = rows
    .filter((row) => Date.parse(row.starts_at) < instant)
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  return [...upcoming, ...past];
}

export async function getCita(id: string): Promise<CitaRow | null> {
  if (!UUID.test(id)) return null;
  const db = sql();
  const rows = await db.query(
    `SELECT ${CITA_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     LEFT JOIN avila.medico m ON m.id = c.medico_id
     LEFT JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.id = $1::uuid
     LIMIT 1`,
    [id],
  );
  const row = rows[0];
  return row ? mapRow(row) : null;
}

export type PersonSearch = {
  matches: PersonMatch[];
  truncated: boolean;
  tooShort: boolean;
};

export async function searchPeople(name: string, cedula: string): Promise<PersonSearch> {
  const plan = personSearchPlan(name, cedula);
  if (plan.useName === "0" && plan.useCi === "0") {
    return { matches: [], truncated: false, tooShort: plan.tooShort };
  }
  const [t0, t1, t2, t3] = plan.tokens;
  const db = sql();
  const rows = await db`
    SELECT id::text AS id, full_name, identity_number, phone
    FROM (
      SELECT
        p.id,
        p.full_name,
        p.identity_number,
        p.phone,
        p.name_folded,
        regexp_replace(coalesce(p.identity_number, ''), '\\D', '', 'g') AS digits
      FROM avila.person p
    ) person
    WHERE (
      ${plan.useCi} = '1'
      AND (
        digits = ${plan.ci}
        OR (
          (${plan.useName} = '0' OR (
            name_folded LIKE '%' || ${t0} || '%' ESCAPE '\\'
            AND (${t1} = '' OR name_folded LIKE '%' || ${t1} || '%' ESCAPE '\\')
            AND (${t2} = '' OR name_folded LIKE '%' || ${t2} || '%' ESCAPE '\\')
            AND (${t3} = '' OR name_folded LIKE '%' || ${t3} || '%' ESCAPE '\\')
          ))
          AND (digits LIKE ${plan.ci} || '%' OR ${plan.ci} LIKE digits || '%')
        )
      )
    )
    OR (
      ${plan.useName} = '1'
      AND ${plan.useCi} = '0'
      AND name_folded LIKE '%' || ${t0} || '%' ESCAPE '\\'
      AND (${t1} = '' OR name_folded LIKE '%' || ${t1} || '%' ESCAPE '\\')
      AND (${t2} = '' OR name_folded LIKE '%' || ${t2} || '%' ESCAPE '\\')
      AND (${t3} = '' OR name_folded LIKE '%' || ${t3} || '%' ESCAPE '\\')
    )
    ORDER BY
      CASE
        WHEN ${plan.ci} <> '' AND digits = ${plan.ci} THEN 0
        WHEN name_folded = ${plan.folded} THEN 1
        WHEN name_folded LIKE ${likePiece(plan.folded)} || '%' ESCAPE '\\' THEN 2
        ELSE 3
      END,
      length(name_folded),
      full_name
    LIMIT 9
  `;
  const matches = rows.flatMap((row) => {
    if (typeof row.id !== "string") return [];
    return [
      {
        id: row.id,
        full_name: typeof row.full_name === "string" ? row.full_name : null,
        identity_number: typeof row.identity_number === "string" ? row.identity_number : null,
        phone: typeof row.phone === "string" ? row.phone : null,
      },
    ];
  });
  return { matches: matches.slice(0, 8), truncated: matches.length > 8, tooShort: false };
}

export async function listMedicoOptions(): Promise<MedicoOption[]> {
  const db = sql();
  const rows = await db`
    SELECT id::text AS id, title, full_name
    FROM avila.medico
    WHERE merged_into IS NULL
    ORDER BY full_name
    LIMIT 300
  `;
  return rows.flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.full_name !== "string") return [];
    const title = row.title === "dra" ? "Dra." : "Dr.";
    return [{ id: row.id, label: `${title} ${row.full_name}` }];
  });
}

export async function listServicioOptions(): Promise<ServicioOption[]> {
  const db = sql();
  const rows = await db`
    SELECT code, name_es
    FROM avila.estudio_tipo
    ORDER BY sort_order, name_es
  `;
  return rows.flatMap((row) => {
    if (typeof row.code !== "string" || typeof row.name_es !== "string") return [];
    return [{ code: row.code, label: row.name_es }];
  });
}

async function clockRange(day: string, start: string, end: string): Promise<{ starts: string; ends: string } | null> {
  if (!isRealDay(day) || !CLOCK.test(start) || !CLOCK.test(end) || end <= start) return null;
  const db = sql();
  const [row] = await db`
    SELECT
      (${day} || ' ' || ${start})::timestamp AT TIME ZONE 'America/Caracas' AS starts_at,
      (${day} || ' ' || ${end})::timestamp AT TIME ZONE 'America/Caracas' AS ends_at
  `;
  const starts = text(row?.starts_at);
  const ends = text(row?.ends_at);
  if (!starts || !ends) return null;
  return { starts, ends };
}

async function overlappingDoctor(medicoId: string, starts: string, ends: string, ignoreId: string | null): Promise<string | null> {
  const db = sql();
  const [row] = await db`
    SELECT to_char(starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS time_label
    FROM avila.cita
    WHERE medico_id = ${medicoId}::uuid
      AND status IN ('solicitada', 'confirmada')
      AND (${ignoreId}::uuid IS NULL OR id <> ${ignoreId}::uuid)
      AND starts_at < ${ends}::timestamptz
      AND ends_at > ${starts}::timestamptz
    ORDER BY starts_at
    LIMIT 1
  `;
  return typeof row?.time_label === "string" ? row.time_label : null;
}

async function resolvePerson(input: {
  personId: string;
  name: string;
  phone: string;
  cedula: string;
  createNew: boolean;
}): Promise<{ id: string } | { create: { name: string; phone: string | null; cedula: string } } | { error: CitaWriteError }> {
  const name = input.name.trim().slice(0, 120);
  const phone = input.phone.trim().slice(0, 40) || null;
  const cedula = input.cedula.replace(/\D/g, "").slice(0, 20);
  if (cedula) {
    const db = sql();
    const [row] = await db`
      SELECT id::text AS id
      FROM avila.person
      WHERE regexp_replace(coalesce(identity_number, ''), '\\D', '', 'g') = ${cedula}
      LIMIT 1
    `;
    if (typeof row?.id === "string") return { id: row.id };
  }
  if (UUID.test(input.personId) && !input.createNew) {
    const db = sql();
    const [row] = await db`SELECT id::text AS id FROM avila.person WHERE id = ${input.personId}::uuid LIMIT 1`;
    if (typeof row?.id === "string") return { id: row.id };
    return { error: "persona" };
  }
  const found = await searchPeople(name, "");
  if (found.tooShort || !name) return { error: "nombre" };
  if (found.matches.length > 0 && !input.createNew) return { error: "persona" };
  return { create: { name, phone, cedula } };
}

async function insertCita(input: {
  personId: string;
  starts: string;
  ends: string;
  place: CitaPlace;
  medicoId: string | null;
  servicio: string | null;
  exam: string | null;
  createdBy: string;
}): Promise<string | null> {
  const db = sql();
  const [row] = await db`
    INSERT INTO avila.cita (
      person_id, starts_at, ends_at, place, medico_id, estudio_tipo_code, exam_label, created_by
    )
    VALUES (
      ${input.personId}::uuid,
      ${input.starts}::timestamptz,
      ${input.ends}::timestamptz,
      ${input.place},
      ${input.medicoId}::uuid,
      ${input.servicio},
      ${input.exam},
      ${input.createdBy}::uuid
    )
    RETURNING id::text AS id
  `;
  return typeof row?.id === "string" ? row.id : null;
}

export async function createCita(input: {
  personId: string;
  name: string;
  phone: string;
  cedula: string;
  createNew: boolean;
  day: string;
  start: string;
  end: string;
  place: string;
  kind: string;
  medicoId: string;
  servicio: string;
  exam: string;
  createdBy: string;
}): Promise<WriteResult> {
  if (!isPlace(input.place)) return { error: "datos" };
  const range = await clockRange(input.day, input.start, input.end);
  if (!range) return { error: "horario" };
  const consulta = input.kind === "consulta";
  const estudio = input.kind === "estudio";
  if (consulta === estudio) return { error: "asignacion" };
  const medicoId = consulta ? input.medicoId : "";
  const servicio = estudio ? input.servicio : "";
  const exam = estudio ? input.exam.trim().slice(0, 120) : "";
  if (consulta && !UUID.test(medicoId)) return { error: "asignacion" };
  if (estudio && !/^[a-z0-9_]+$/.test(servicio)) return { error: "asignacion" };
  const db = sql();
  if (consulta) {
    const [medico] = await db`
      SELECT id FROM avila.medico WHERE id = ${medicoId}::uuid AND merged_into IS NULL LIMIT 1
    `;
    if (!medico) return { error: "asignacion" };
    const clash = await overlappingDoctor(medicoId, range.starts, range.ends, null);
    if (clash) return { error: "solape", time: clash };
  } else {
    const [tipo] = await db`SELECT code FROM avila.estudio_tipo WHERE code = ${servicio} LIMIT 1`;
    if (!tipo) return { error: "asignacion" };
  }
  const person = await resolvePerson(input);
  if ("error" in person) return person;
  const assignee = {
    starts: range.starts,
    ends: range.ends,
    place: input.place,
    medicoId: consulta ? medicoId : null,
    servicio: estudio ? servicio : null,
    exam: exam || null,
    createdBy: input.createdBy,
  };
  const id = "id" in person ? await insertCita({ personId: person.id, ...assignee }) : await insertCitaWithPerson(person.create, assignee);
  if (!id) return { error: "datos" };
  return { error: null, id, day: input.day };
}

async function insertCitaWithPerson(
  person: { name: string; phone: string | null; cedula: string },
  cita: {
    starts: string;
    ends: string;
    place: CitaPlace;
    medicoId: string | null;
    servicio: string | null;
    exam: string | null;
    createdBy: string;
  },
): Promise<string | null> {
  const db = sql();
  const provisional = randomUUID();
  const identityType = person.cedula ? "cedula" : "unknown";
  const [row] = await db`
    WITH created AS (
      INSERT INTO avila.person (identity_type, identity_number, full_name, phone, provisional_key)
      VALUES (
        ${identityType}::avila.identity_type,
        ${person.cedula || null},
        ${person.name},
        ${person.phone},
        ${provisional}
      )
      RETURNING id
    )
    INSERT INTO avila.cita (
      person_id, starts_at, ends_at, place, medico_id, estudio_tipo_code, exam_label, created_by
    )
    SELECT
      created.id,
      ${cita.starts}::timestamptz,
      ${cita.ends}::timestamptz,
      ${cita.place},
      ${cita.medicoId}::uuid,
      ${cita.servicio},
      ${cita.exam},
      ${cita.createdBy}::uuid
    FROM created
    RETURNING id::text AS id
  `;
  return typeof row?.id === "string" ? row.id : null;
}

export async function reassignCita(input: {
  id: string;
  day: string;
  start: string;
  end: string;
  place: string;
  kind: string;
  medicoId: string;
  servicio: string;
  exam: string;
}): Promise<WriteResult> {
  const current = await getCita(input.id);
  if (!current) return { error: "datos" };
  if (current.status !== "solicitada" && current.status !== "confirmada") return { error: "estado" };
  if (!isPlace(input.place)) return { error: "datos" };
  const range = await clockRange(input.day, input.start, input.end);
  if (!range) return { error: "horario" };
  const consulta = input.kind === "consulta";
  const estudio = input.kind === "estudio";
  if (consulta === estudio) return { error: "asignacion" };
  const db = sql();
  if (consulta) {
    if (!UUID.test(input.medicoId)) return { error: "asignacion" };
    const [medico] = await db`
      SELECT id FROM avila.medico WHERE id = ${input.medicoId}::uuid AND merged_into IS NULL LIMIT 1
    `;
    if (!medico) return { error: "asignacion" };
    const clash = await overlappingDoctor(input.medicoId, range.starts, range.ends, input.id);
    if (clash) return { error: "solape", time: clash };
    await db`
      UPDATE avila.cita
      SET starts_at = ${range.starts}::timestamptz,
          ends_at = ${range.ends}::timestamptz,
          place = ${input.place},
          medico_id = ${input.medicoId}::uuid,
          estudio_tipo_code = NULL,
          exam_label = NULL,
          updated_at = now()
      WHERE id = ${input.id}::uuid
    `;
  } else {
    if (!/^[a-z0-9_]+$/.test(input.servicio)) return { error: "asignacion" };
    const [tipo] = await db`SELECT code FROM avila.estudio_tipo WHERE code = ${input.servicio} LIMIT 1`;
    if (!tipo) return { error: "asignacion" };
    const exam = input.exam.trim().slice(0, 120);
    await db`
      UPDATE avila.cita
      SET starts_at = ${range.starts}::timestamptz,
          ends_at = ${range.ends}::timestamptz,
          place = ${input.place},
          medico_id = NULL,
          estudio_tipo_code = ${input.servicio},
          exam_label = ${exam || null},
          updated_at = now()
      WHERE id = ${input.id}::uuid
    `;
  }
  return { error: null, id: input.id, day: input.day };
}

export async function moveCitaStatus(input: {
  id: string;
  status: string;
  atencionId: string;
  estudioId: string;
}): Promise<{ error: CitaWriteError } | { error: null }> {
  if (!isStatus(input.status)) return { error: "estado" };
  const current = await getCita(input.id);
  if (!current) return { error: "datos" };
  if (!canMoveCitaStatus(current.status, input.status)) return { error: "estado" };
  const atencionId = input.atencionId.trim();
  const estudioId = input.estudioId.trim();
  const db = sql();
  if (input.status === "realizada" && atencionId) {
    if (!UUID.test(atencionId)) return { error: "enlace" };
    const [row] = await db`SELECT id FROM avila.atencion WHERE id = ${atencionId}::uuid LIMIT 1`;
    if (!row) return { error: "enlace" };
  }
  if (input.status === "realizada" && estudioId) {
    if (!UUID.test(estudioId)) return { error: "enlace" };
    const [row] = await db`SELECT id FROM avila.estudio WHERE id = ${estudioId}::uuid LIMIT 1`;
    if (!row) return { error: "enlace" };
  }
  await db`
    UPDATE avila.cita
    SET status = ${input.status},
        atencion_id = CASE WHEN ${input.status} = 'realizada' AND ${atencionId} <> '' THEN ${atencionId}::uuid ELSE atencion_id END,
        estudio_id = CASE WHEN ${input.status} = 'realizada' AND ${estudioId} <> '' THEN ${estudioId}::uuid ELSE estudio_id END,
        updated_at = now()
    WHERE id = ${input.id}::uuid
  `;
  return { error: null };
}
