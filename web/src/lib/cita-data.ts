import { randomUUID } from "node:crypto";
import {
  canMoveCitaStatus,
  type CitaStatus,
} from "@/lib/access";
import {
  CITA_PLACE_LABELS,
  CITA_STATUS_LABELS,
  type CitaPlace,
} from "@/lib/cita-labels";
import { parseCitaDateWindow, parseCitaDay, todayInCaracas, type CitaDateWindow } from "@/lib/cita-day";
import { sql } from "@/lib/db";
import { syncResultadoTipoForCita } from "@/lib/estudio-desk-data";

export { parseCitaDateWindow, parseCitaDay, todayInCaracas, type CitaDateWindow };
import { hasUsablePersonName, likePiece, personSearchPlan } from "@/lib/person-fold";

export { CITA_PLACE_LABELS, CITA_STATUS_LABELS, type CitaPlace };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^\d{2}:\d{2}$/;
const CODE = /^[a-z][a-z0-9_]{0,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CitaWriteError =
  | "nombre"
  | "horario"
  | "asignacion"
  | "solape"
  | "persona"
  | "sin_nombre"
  | "estado"
  | "enlace"
  | "datos";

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

export type EspecialidadChoice = {
  code: string;
  name: string;
  level: number;
  area: string;
};

export type MedicoOption = {
  id: string;
  label: string;
  specialties: string[];
  primary: string;
};

export type ServicioOption = { code: string; label: string };

export type ExamenOption = {
  code: string;
  label: string;
  servicio: string;
  level: number;
  parentCode: string | null;
};

export type CitaAssigneeCatalog = {
  especialidades: EspecialidadChoice[];
  medicos: MedicoOption[];
  servicios: ServicioOption[];
  examenes: ExamenOption[];
};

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

function summarizeCitaRows(mapped: CitaRow[]): { rows: CitaRow[]; counts: DayCounts } {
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

export async function listCitasForWindow(
  desde: string,
  hasta: string,
): Promise<{ rows: CitaRow[]; counts: DayCounts }> {
  if (!isRealDay(desde) || !isRealDay(hasta) || hasta < desde) return summarizeCitaRows([]);
  const db = sql();
  const rows = await db.query(
    `SELECT ${CITA_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     LEFT JOIN avila.medico m ON m.id = c.medico_id
     LEFT JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.starts_at >= ($1::date::timestamp AT TIME ZONE 'America/Caracas')
       AND c.starts_at < (($2::date + 1)::timestamp AT TIME ZONE 'America/Caracas')
     ORDER BY c.starts_at, p.full_name`,
    [desde, hasta],
  );
  const mapped = rows.flatMap((row) => {
    const cita = mapRow(row);
    return cita ? [cita] : [];
  });
  return summarizeCitaRows(mapped);
}

export async function listCitasForDay(day: string): Promise<{ rows: CitaRow[]; counts: DayCounts }> {
  if (!isRealDay(day)) return summarizeCitaRows([]);
  return listCitasForWindow(day, day);
}

/** Citas assigned to one doctor in a Caracas calendar window (inclusive). */
export async function listCitasForMedicoWindow(
  medicoId: string,
  desde: string,
  hasta: string,
): Promise<{ rows: CitaRow[]; counts: DayCounts }> {
  if (!UUID.test(medicoId) || !isRealDay(desde) || !isRealDay(hasta) || hasta < desde) return summarizeCitaRows([]);
  const db = sql();
  const rows = await db.query(
    `SELECT ${CITA_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     LEFT JOIN avila.medico m ON m.id = c.medico_id
     LEFT JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.medico_id = $3::uuid
       AND c.starts_at >= ($1::date::timestamp AT TIME ZONE 'America/Caracas')
       AND c.starts_at < (($2::date + 1)::timestamp AT TIME ZONE 'America/Caracas')
     ORDER BY c.starts_at, p.full_name`,
    [desde, hasta, medicoId],
  );
  const mapped = rows.flatMap((row) => {
    const cita = mapRow(row);
    return cita ? [cita] : [];
  });
  return summarizeCitaRows(mapped);
}

export async function listCitasForMedicoDay(medicoId: string, day: string): Promise<{ rows: CitaRow[]; counts: DayCounts }> {
  if (!UUID.test(medicoId) || !isRealDay(day)) return summarizeCitaRows([]);
  return listCitasForMedicoWindow(medicoId, day, day);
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
      WHERE coalesce(nullif(trim(p.full_name), ''), '') <> ''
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
    if (typeof row.id !== "string" || !hasUsablePersonName(row.full_name)) return [];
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

function specialtyLinks(value: unknown): { code: string; primary: boolean }[] {
  let raw: unknown = value;
  if (typeof value === "string") {
    try {
      raw = JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object" || !("code" in item)) return [];
    const code = item.code;
    if (typeof code !== "string" || !code) return [];
    const primary = "primary" in item && item.primary === true;
    return [{ code, primary }];
  });
}

/** Specialties, doctors, services, and exams that the stored links actually support. */
export async function listCitaAssigneeCatalog(): Promise<CitaAssigneeCatalog> {
  const db = sql();
  const [especialidades, medicos, servicios, examenes] = await Promise.all([
    db`
      SELECT code, name_es, level, area_name
      FROM avila.v_especialidad_tree
      WHERE active AND own_medicos > 0
      ORDER BY area_sort, coalesce(parent_code, code), level, name_es
    `,
    db`
      SELECT m.id::text AS id,
             m.title,
             m.full_name,
             COALESCE(
               json_agg(
                 json_build_object('code', e.code, 'primary', me.is_primary)
                 ORDER BY me.is_primary DESC, e.name_es
               ),
               '[]'::json
             ) AS links
      FROM avila.medico m
      JOIN avila.medico_especialidad me ON me.medico_id = m.id
      JOIN avila.especialidad e ON e.id = me.especialidad_id AND e.active
      WHERE m.merged_into IS NULL
      GROUP BY m.id, m.title, m.full_name
      ORDER BY m.full_name
    `,
    db`
      SELECT t.code, t.name_es
      FROM avila.estudio_tipo t
      WHERE EXISTS (
        SELECT 1 FROM avila.estudio_catalogo c WHERE c.estudio_tipo_code = t.code
      )
      ORDER BY t.sort_order, t.name_es
    `,
    db`
      SELECT c.code, c.name_es, c.level, c.estudio_tipo_code, p.code AS parent_code
      FROM avila.estudio_catalogo c
      LEFT JOIN avila.estudio_catalogo p ON p.id = c.parent_id
      ORDER BY c.estudio_tipo_code, coalesce(p.name_es, c.name_es), c.level, c.name_es
    `,
  ]);

  return {
    especialidades: especialidades.flatMap((row) => {
      if (typeof row.code !== "string" || typeof row.name_es !== "string" || typeof row.area_name !== "string") return [];
      const level = Number(row.level);
      if (level !== 1 && level !== 2) return [];
      return [{ code: row.code, name: row.name_es, level, area: row.area_name }];
    }),
    medicos: medicos.flatMap((row) => {
      if (typeof row.id !== "string" || typeof row.full_name !== "string") return [];
      const links = specialtyLinks(row.links);
      if (links.length === 0) return [];
      const title = row.title === "dra" ? "Dra." : "Dr.";
      const primary = links.find((link) => link.primary)?.code ?? links[0].code;
      return [{
        id: row.id,
        label: `${title} ${row.full_name}`,
        specialties: [...new Set(links.map((link) => link.code))],
        primary,
      }];
    }),
    servicios: servicios.flatMap((row) => {
      if (typeof row.code !== "string" || typeof row.name_es !== "string") return [];
      return [{ code: row.code, label: row.name_es }];
    }),
    examenes: examenes.flatMap((row) => {
      if (typeof row.code !== "string" || typeof row.name_es !== "string" || typeof row.estudio_tipo_code !== "string") return [];
      const level = Number(row.level);
      if (level !== 1 && level !== 2) return [];
      return [{
        code: row.code,
        label: row.name_es,
        servicio: row.estudio_tipo_code,
        level,
        parentCode: typeof row.parent_code === "string" ? row.parent_code : null,
      }];
    }),
  };
}

async function doctorInSpecialty(medicoId: string, especialidad: string): Promise<boolean> {
  if (!UUID.test(medicoId) || !CODE.test(especialidad)) return false;
  const db = sql();
  const [row] = await db`
    SELECT m.id
    FROM avila.medico m
    JOIN avila.medico_especialidad me ON me.medico_id = m.id
    JOIN avila.especialidad e ON e.id = me.especialidad_id AND e.active
    WHERE m.id = ${medicoId}::uuid
      AND m.merged_into IS NULL
      AND e.code = ${especialidad}
    LIMIT 1
  `;
  return Boolean(row);
}

async function examLabelForServicio(servicio: string, exam: string): Promise<string | null | false> {
  if (!CODE.test(servicio)) return false;
  const db = sql();
  const [tipo] = await db`
    SELECT t.code
    FROM avila.estudio_tipo t
    WHERE t.code = ${servicio}
      AND EXISTS (
        SELECT 1 FROM avila.estudio_catalogo c WHERE c.estudio_tipo_code = t.code
      )
    LIMIT 1
  `;
  if (!tipo) return false;
  const code = exam.trim();
  if (!code) return null;
  if (!CODE.test(code)) return false;
  const [row] = await db`
    SELECT name_es
    FROM avila.estudio_catalogo
    WHERE code = ${code} AND estudio_tipo_code = ${servicio}
    LIMIT 1
  `;
  return typeof row?.name_es === "string" ? row.name_es : false;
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

/** Time of the clashing cita when the database trigger rejected a write, otherwise null. */
function overlapTimeFrom(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const { code, message, detail } = error as { code?: unknown; message?: unknown; detail?: unknown };
  if (code !== "23P01" || typeof message !== "string" || !message.includes("cita_doctor_overlap")) return null;
  return typeof detail === "string" ? detail : "";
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
    const [named] = await db`
      SELECT id::text AS id
      FROM avila.person
      WHERE regexp_replace(coalesce(identity_number, ''), '\\D', '', 'g') = ${cedula}
        AND coalesce(nullif(trim(full_name), ''), '') <> ''
      LIMIT 1
    `;
    if (typeof named?.id === "string") return { id: named.id };
    const [nameless] = await db`
      SELECT id::text AS id
      FROM avila.person
      WHERE regexp_replace(coalesce(identity_number, ''), '\\D', '', 'g') = ${cedula}
        AND coalesce(nullif(trim(full_name), ''), '') = ''
      LIMIT 1
    `;
    if (typeof nameless?.id === "string") return { error: "sin_nombre" };
  }
  if (UUID.test(input.personId) && !input.createNew) {
    const db = sql();
    const [row] = await db`
      SELECT id::text AS id, full_name
      FROM avila.person
      WHERE id = ${input.personId}::uuid
      LIMIT 1
    `;
    if (typeof row?.id !== "string") return { error: "persona" };
    if (!hasUsablePersonName(row.full_name)) return { error: "sin_nombre" };
    return { id: row.id };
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
  especialidad: string;
  medicoId: string;
  servicio: string;
  exam: string;
  createdBy: string;
  ordenItemId?: string;
}): Promise<WriteResult> {
  if (!isPlace(input.place)) return { error: "datos" };
  const range = await clockRange(input.day, input.start, input.end);
  if (!range) return { error: "horario" };
  const consulta = input.kind === "consulta";
  const estudio = input.kind === "estudio";
  if (consulta === estudio) return { error: "asignacion" };
  const medicoId = consulta ? input.medicoId : "";
  const servicio = estudio ? input.servicio : "";
  let exam: string | null = null;
  if (consulta) {
    const linked = await doctorInSpecialty(medicoId, input.especialidad);
    if (!linked) return { error: "asignacion" };
    const clash = await overlappingDoctor(medicoId, range.starts, range.ends, null);
    if (clash) return { error: "solape", time: clash };
  } else {
    const label = await examLabelForServicio(servicio, input.exam);
    if (label === false) return { error: "asignacion" };
    exam = label;
  }
  const person = await resolvePerson(input);
  if ("error" in person) return person;
  const assignee = {
    starts: range.starts,
    ends: range.ends,
    place: input.place,
    medicoId: consulta ? medicoId : null,
    servicio: estudio ? servicio : null,
    exam,
    createdBy: input.createdBy,
  };
  const ordenItemId = input.ordenItemId?.trim() ?? "";
  if (ordenItemId && (!UUID.test(ordenItemId) || !estudio || !("id" in person))) return { error: "datos" };
  let id: string | null;
  try {
    if (ordenItemId && "id" in person) {
      id = await insertCitaWithOrden({ personId: person.id, ...assignee }, ordenItemId);
    } else {
      id = "id" in person ? await insertCita({ personId: person.id, ...assignee }) : await insertCitaWithPerson(person.create, assignee);
    }
  } catch (error) {
    const time = overlapTimeFrom(error);
    if (time !== null) return { error: "solape", time };
    throw error;
  }
  if (!id) return { error: "datos" };
  return { error: null, id, day: input.day };
}

async function insertCitaWithOrden(
  cita: {
    personId: string;
    starts: string;
    ends: string;
    place: CitaPlace;
    medicoId: string | null;
    servicio: string | null;
    exam: string | null;
    createdBy: string;
  },
  ordenItemId: string,
): Promise<string | null> {
  const db = sql();
  const citaId = randomUUID();
  const [row] = await db`
    WITH inserted AS (
      INSERT INTO avila.cita (
        id, person_id, starts_at, ends_at, place, medico_id, estudio_tipo_code, exam_label, created_by
      )
      VALUES (
        ${citaId}::uuid,
        ${cita.personId}::uuid,
        ${cita.starts}::timestamptz,
        ${cita.ends}::timestamptz,
        ${cita.place},
        ${cita.medicoId}::uuid,
        ${cita.servicio},
        ${cita.exam},
        ${cita.createdBy}::uuid
      )
      RETURNING id, person_id, estudio_tipo_code, exam_label
    ),
    attached AS (
      UPDATE avila.estudio_orden_item AS i
      SET cita_id = inserted.id,
          status = 'agendada',
          updated_at = now()
      FROM inserted, avila.estudio_orden AS o
      WHERE i.id = ${ordenItemId}::uuid
        AND i.orden_id = o.id
        AND i.status = 'pendiente'
        AND o.person_id = inserted.person_id
        AND i.estudio_tipo_code = inserted.estudio_tipo_code
        AND coalesce(i.exam_label, '') = coalesce(inserted.exam_label, '')
      RETURNING i.id
    )
    SELECT inserted.id::text AS id
    FROM inserted
    WHERE EXISTS (SELECT 1 FROM attached)
  `;
  if (typeof row?.id === "string") return row.id;
  await db`
    UPDATE avila.cita
    SET status = 'cancelada', updated_at = now()
    WHERE id = ${citaId}::uuid
  `;
  return null;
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
  especialidad: string;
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
    const linked = await doctorInSpecialty(input.medicoId, input.especialidad);
    if (!linked) return { error: "asignacion" };
    const clash = await overlappingDoctor(input.medicoId, range.starts, range.ends, input.id);
    if (clash) return { error: "solape", time: clash };
    try {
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
    } catch (error) {
      const time = overlapTimeFrom(error);
      if (time !== null) return { error: "solape", time };
      throw error;
    }
  } else {
    const exam = await examLabelForServicio(input.servicio, input.exam);
    if (exam === false) return { error: "asignacion" };
    await db`
      UPDATE avila.cita
      SET starts_at = ${range.starts}::timestamptz,
          ends_at = ${range.ends}::timestamptz,
          place = ${input.place},
          medico_id = NULL,
          estudio_tipo_code = ${input.servicio},
          exam_label = ${exam},
          updated_at = now()
      WHERE id = ${input.id}::uuid
    `;
    await syncResultadoTipoForCita(input.id, input.servicio);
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
  const atencionParam = input.status === "realizada" && UUID.test(atencionId) ? atencionId : null;
  const estudioParam = input.status === "realizada" && UUID.test(estudioId) ? estudioId : null;
  try {
    await db`
      UPDATE avila.cita
      SET status = ${input.status},
          atencion_id = COALESCE(${atencionParam}::uuid, atencion_id),
          estudio_id = COALESCE(${estudioParam}::uuid, estudio_id),
          updated_at = now()
      WHERE id = ${input.id}::uuid
    `;
  } catch (error) {
    if (overlapTimeFrom(error) !== null) return { error: "estado" };
    throw error;
  }
  return { error: null };
}
