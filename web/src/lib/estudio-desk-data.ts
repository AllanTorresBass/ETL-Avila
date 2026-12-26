import { sql } from "@/lib/db";
import {
  canManageEstudioTipo,
  canReadEstudioTipo,
  visibleEstudioTipos,
} from "@/lib/estudio-desk-access";
import { isResultadoPathname, resultadoUploadAllowed } from "@/lib/estudio-resultado-rules";
import type { SessionUser } from "@/lib/session-db";
import type { CitaStatus } from "@/lib/access";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, type CitaPlace } from "@/lib/cita-labels";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE = /^[a-z][a-z0-9_]{0,63}$/;

export type EstudioTipoOption = {
  code: string;
  name: string;
};

export type DeskCitaRow = {
  id: string;
  person_id: string;
  person_name: string;
  day_label: string;
  time_label: string;
  end_label: string;
  place: CitaPlace;
  status: CitaStatus;
  estudio_tipo_code: string;
  estudio_tipo_name: string;
  exam_label: string | null;
  file_count: number;
};

export type ResultadoArchivo = {
  id: string;
  content_type: string;
  byte_size: number;
  original_name: string | null;
  created_at: string;
};

export type DeskCitaDetail = DeskCitaRow & {
  starts_at: string;
  ends_at: string;
  archivos: ResultadoArchivo[];
};

export type PersonaMesaResultado = {
  resultado_id: string;
  cita_id: string;
  estudio_tipo_code: string;
  estudio_tipo_name: string;
  exam_label: string | null;
  day_label: string;
  status: CitaStatus;
  archivos: ResultadoArchivo[];
};

export type ResultadoBlob = {
  blob_pathname: string;
  content_type: string;
  estudio_tipo_code: string;
  original_name: string | null;
};

function isStatus(value: unknown): value is CitaStatus {
  return value === "solicitada" || value === "confirmada" || value === "realizada" || value === "cancelada" || value === "no_asistio";
}

function isPlace(value: unknown): value is CitaPlace {
  return value === "hogar" || value === "consultorio";
}

function text(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (value instanceof Date) return value.toISOString();
  return null;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export async function listBookableEstudioTipos(): Promise<EstudioTipoOption[]> {
  const db = sql();
  const rows = await db`
    SELECT t.code, t.name_es
    FROM avila.estudio_tipo t
    WHERE EXISTS (
      SELECT 1 FROM avila.estudio_catalogo c WHERE c.estudio_tipo_code = t.code
    )
    ORDER BY t.sort_order, t.name_es
  `;
  return rows.flatMap((row) => {
    if (typeof row.code !== "string" || typeof row.name_es !== "string") return [];
    return [{ code: row.code, name: row.name_es }];
  });
}

export async function listDeskTiposForUser(user: SessionUser): Promise<EstudioTipoOption[]> {
  return visibleEstudioTipos(user, await listBookableEstudioTipos());
}

function mapDeskRow(row: Record<string, unknown>): DeskCitaRow | null {
  if (
    typeof row.id !== "string" ||
    typeof row.person_id !== "string" ||
    typeof row.day_label !== "string" ||
    typeof row.time_label !== "string" ||
    typeof row.end_label !== "string" ||
    typeof row.estudio_tipo_code !== "string" ||
    !isPlace(row.place) ||
    !isStatus(row.status)
  ) {
    return null;
  }
  return {
    id: row.id,
    person_id: row.person_id,
    person_name: typeof row.person_name === "string" && row.person_name.trim() ? row.person_name : "Sin nombre",
    day_label: row.day_label,
    time_label: row.time_label,
    end_label: row.end_label,
    place: row.place,
    status: row.status,
    estudio_tipo_code: row.estudio_tipo_code,
    estudio_tipo_name: typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : row.estudio_tipo_code,
    exam_label: typeof row.exam_label === "string" && row.exam_label ? row.exam_label : null,
    file_count: num(row.file_count),
  };
}

const DESK_SELECT = `
  c.id::text AS id,
  c.person_id::text AS person_id,
  p.full_name AS person_name,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day_label,
  to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS time_label,
  to_char(c.ends_at AT TIME ZONE 'America/Caracas', 'HH24:MI') AS end_label,
  c.place,
  c.status,
  c.estudio_tipo_code,
  t.name_es AS estudio_tipo_name,
  c.exam_label,
  (
    SELECT count(*)::int
    FROM avila.estudio_resultado r
    JOIN avila.estudio_resultado_archivo a ON a.resultado_id = r.id
    WHERE r.cita_id = c.id
  ) AS file_count
`;

export async function listDeskCitas(
  user: SessionUser,
  tipo: string,
  query: string,
): Promise<DeskCitaRow[]> {
  if (!CODE.test(tipo) || !canReadEstudioTipo(user, tipo)) return [];
  const db = sql();
  const like = query ? `%${query}%` : "";
  const rows = await db.query(
    `SELECT ${DESK_SELECT}
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.estudio_tipo_code = $1
       AND ($2 = '' OR p.full_name ILIKE $3)
     ORDER BY c.starts_at DESC, p.full_name`,
    [tipo, query, like],
  );
  return rows.flatMap((row) => {
    const mapped = mapDeskRow(row);
    return mapped ? [mapped] : [];
  });
}

function mapArchivo(row: Record<string, unknown>): ResultadoArchivo | null {
  if (typeof row.id !== "string" || typeof row.content_type !== "string") return null;
  return {
    id: row.id,
    content_type: row.content_type,
    byte_size: num(row.byte_size),
    original_name: typeof row.original_name === "string" ? row.original_name : null,
    created_at: text(row.created_at) ?? "",
  };
}

export async function getDeskCita(user: SessionUser, citaId: string): Promise<DeskCitaDetail | null> {
  if (!UUID.test(citaId)) return null;
  const db = sql();
  const rows = await db.query(
    `SELECT ${DESK_SELECT},
            c.starts_at::text AS starts_at,
            c.ends_at::text AS ends_at
     FROM avila.cita c
     JOIN avila.person p ON p.id = c.person_id
     JOIN avila.estudio_tipo t ON t.code = c.estudio_tipo_code
     WHERE c.id = $1::uuid
     LIMIT 1`,
    [citaId],
  );
  const mapped = rows[0] ? mapDeskRow(rows[0]) : null;
  if (!mapped || !canReadEstudioTipo(user, mapped.estudio_tipo_code)) return null;
  const startsAt = text(rows[0]?.starts_at);
  const endsAt = text(rows[0]?.ends_at);
  if (!startsAt || !endsAt) return null;
  const files = await db`
    SELECT a.id::text AS id, a.content_type, a.byte_size, a.original_name, a.created_at
    FROM avila.estudio_resultado r
    JOIN avila.estudio_resultado_archivo a ON a.resultado_id = r.id
    WHERE r.cita_id = ${citaId}::uuid
    ORDER BY a.created_at, a.id
  `;
  return {
    ...mapped,
    starts_at: startsAt,
    ends_at: endsAt,
    archivos: files.flatMap((row) => {
      const file = mapArchivo(row);
      return file ? [file] : [];
    }),
  };
}

export async function listMesaResultadosForPerson(
  user: SessionUser,
  personId: string,
): Promise<PersonaMesaResultado[]> {
  if (!UUID.test(personId)) return [];
  const db = sql();
  const rows = await db`
    SELECT r.id::text AS resultado_id,
           r.cita_id::text AS cita_id,
           r.estudio_tipo_code,
           t.name_es AS estudio_tipo_name,
           c.exam_label,
           c.status,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day_label
    FROM avila.estudio_resultado r
    JOIN avila.cita c ON c.id = r.cita_id
    JOIN avila.estudio_tipo t ON t.code = r.estudio_tipo_code
    WHERE r.person_id = ${personId}::uuid
    ORDER BY c.starts_at DESC
  `;
  const visible = rows.flatMap((row) => {
    if (
      typeof row.resultado_id !== "string" ||
      typeof row.cita_id !== "string" ||
      typeof row.estudio_tipo_code !== "string" ||
      typeof row.day_label !== "string" ||
      !isStatus(row.status) ||
      !canReadEstudioTipo(user, row.estudio_tipo_code)
    ) {
      return [];
    }
    return [
      {
        resultado_id: row.resultado_id,
        cita_id: row.cita_id,
        estudio_tipo_code: row.estudio_tipo_code,
        estudio_tipo_name: typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : row.estudio_tipo_code,
        exam_label: typeof row.exam_label === "string" && row.exam_label ? row.exam_label : null,
        day_label: row.day_label,
        status: row.status,
        archivos: [] as ResultadoArchivo[],
      },
    ];
  });
  if (visible.length === 0) return [];
  const ids = visible.map((row) => row.resultado_id);
  const files = await db`
    SELECT a.resultado_id::text AS resultado_id,
           a.id::text AS id,
           a.content_type,
           a.byte_size,
           a.original_name,
           a.created_at
    FROM avila.estudio_resultado_archivo a
    WHERE a.resultado_id = ANY(${ids})
    ORDER BY a.created_at, a.id
  `;
  const byResultado = new Map<string, ResultadoArchivo[]>();
  for (const row of files) {
    const resultadoId = typeof row.resultado_id === "string" ? row.resultado_id : "";
    const file = mapArchivo(row);
    if (!resultadoId || !file) continue;
    const list = byResultado.get(resultadoId) ?? [];
    list.push(file);
    byResultado.set(resultadoId, list);
  }
  return visible
    .map((row) => ({ ...row, archivos: byResultado.get(row.resultado_id) ?? [] }))
    .filter((row) => row.archivos.length > 0);
}

export async function getResultadoBlobForUser(
  user: SessionUser,
  fileId: string,
): Promise<ResultadoBlob | null> {
  if (!UUID.test(fileId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT a.blob_pathname, a.content_type, a.original_name, r.estudio_tipo_code
    FROM avila.estudio_resultado_archivo a
    JOIN avila.estudio_resultado r ON r.id = a.resultado_id
    WHERE a.id = ${fileId}::uuid
    LIMIT 1
  `;
  if (
    !row ||
    typeof row.blob_pathname !== "string" ||
    typeof row.content_type !== "string" ||
    typeof row.estudio_tipo_code !== "string"
  ) {
    return null;
  }
  if (!canReadEstudioTipo(user, row.estudio_tipo_code)) return null;
  return {
    blob_pathname: row.blob_pathname,
    content_type: row.content_type,
    estudio_tipo_code: row.estudio_tipo_code,
    original_name: typeof row.original_name === "string" && row.original_name.trim() ? row.original_name.trim() : null,
  };
}

export type ResultadoWriteError = "datos" | "estado" | "permiso" | "archivo";

async function ensureResultado(input: {
  citaId: string;
  personId: string;
  tipo: string;
  userId: string;
}): Promise<string | null> {
  const db = sql();
  const [existing] = await db`
    SELECT id::text AS id FROM avila.estudio_resultado WHERE cita_id = ${input.citaId}::uuid LIMIT 1
  `;
  if (typeof existing?.id === "string") {
    await db`
      UPDATE avila.estudio_resultado
      SET estudio_tipo_code = ${input.tipo},
          person_id = ${input.personId}::uuid,
          updated_at = now()
      WHERE id = ${existing.id}::uuid
    `;
    return existing.id;
  }
  const [created] = await db`
    INSERT INTO avila.estudio_resultado (cita_id, person_id, estudio_tipo_code, created_by)
    VALUES (${input.citaId}::uuid, ${input.personId}::uuid, ${input.tipo}, ${input.userId}::uuid)
    RETURNING id::text AS id
  `;
  return typeof created?.id === "string" ? created.id : null;
}

export async function addResultadoArchivo(input: {
  user: SessionUser;
  citaId: string;
  pathname: string;
  contentType: string;
  byteSize: number;
  originalName: string;
}): Promise<{ error: ResultadoWriteError } | { error: null; fileId: string }> {
  const cita = await getDeskCita(input.user, input.citaId);
  if (!cita) return { error: "datos" };
  if (!canManageEstudioTipo(input.user, cita.estudio_tipo_code)) return { error: "permiso" };
  if (!resultadoUploadAllowed(cita.status)) return { error: "estado" };
  if (!isResultadoPathname(input.pathname, cita.id) || input.byteSize <= 0) return { error: "archivo" };
  const resultadoId = await ensureResultado({
    citaId: cita.id,
    personId: cita.person_id,
    tipo: cita.estudio_tipo_code,
    userId: input.user.id,
  });
  if (!resultadoId) return { error: "datos" };
  const db = sql();
  const name = input.originalName.trim().slice(0, 180) || null;
  const [row] = await db`
    INSERT INTO avila.estudio_resultado_archivo (
      resultado_id, blob_pathname, content_type, byte_size, original_name, uploaded_by
    )
    VALUES (
      ${resultadoId}::uuid,
      ${input.pathname},
      ${input.contentType},
      ${input.byteSize},
      ${name},
      ${input.user.id}::uuid
    )
    RETURNING id::text AS id
  `;
  if (typeof row?.id !== "string") return { error: "datos" };
  await db`UPDATE avila.estudio_resultado SET updated_at = now() WHERE id = ${resultadoId}::uuid`;
  return { error: null, fileId: row.id };
}

export async function replaceResultadoArchivo(input: {
  user: SessionUser;
  citaId: string;
  fileId: string;
  pathname: string;
  contentType: string;
  byteSize: number;
  originalName: string;
}): Promise<{ error: ResultadoWriteError } | { error: null; previousPath: string }> {
  if (!UUID.test(input.fileId)) return { error: "datos" };
  const cita = await getDeskCita(input.user, input.citaId);
  if (!cita) return { error: "datos" };
  if (!canManageEstudioTipo(input.user, cita.estudio_tipo_code)) return { error: "permiso" };
  if (!resultadoUploadAllowed(cita.status)) return { error: "estado" };
  if (!isResultadoPathname(input.pathname, cita.id) || input.byteSize <= 0) return { error: "archivo" };
  const db = sql();
  const [current] = await db`
    SELECT a.id::text AS id, a.blob_pathname
    FROM avila.estudio_resultado_archivo a
    JOIN avila.estudio_resultado r ON r.id = a.resultado_id
    WHERE a.id = ${input.fileId}::uuid AND r.cita_id = ${cita.id}::uuid
    LIMIT 1
  `;
  if (!current || typeof current.blob_pathname !== "string") return { error: "datos" };
  const name = input.originalName.trim().slice(0, 180) || null;
  await db`
    UPDATE avila.estudio_resultado_archivo
    SET blob_pathname = ${input.pathname},
        content_type = ${input.contentType},
        byte_size = ${input.byteSize},
        original_name = ${name},
        uploaded_by = ${input.user.id}::uuid,
        updated_at = now()
    WHERE id = ${input.fileId}::uuid
  `;
  return { error: null, previousPath: current.blob_pathname };
}

export async function syncResultadoTipoForCita(citaId: string, tipo: string | null): Promise<void> {
  if (!UUID.test(citaId) || !tipo || !CODE.test(tipo)) return;
  const db = sql();
  await db`
    UPDATE avila.estudio_resultado
    SET estudio_tipo_code = ${tipo}, updated_at = now()
    WHERE cita_id = ${citaId}::uuid
  `;
}

export { CITA_PLACE_LABELS, CITA_STATUS_LABELS };
