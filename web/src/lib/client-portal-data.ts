import { sql } from "@/lib/db";
import { isUuid } from "@/lib/client-data";
import { getCita, listCitasForPerson, type CitaRow } from "@/lib/cita-data";
import { citaIsOpen } from "@/lib/cita-labels";
import type { UploadedBlobRow } from "@/lib/document-blob-data";
import {
  findPublishedConsultForStudyCita,
  getPublishedConsultCareForPerson,
  listPublishedPlanCitaIds,
  type PublishedConsultCare,
  type PublishedConsultRef,
} from "@/lib/consult-care-data";
import { getPersonaDetail } from "@/lib/persona-data";

export type PortalDocument = {
  id: string;
  documentType: string;
  uploaded: boolean;
  pageIndex: number | null;
  invoiceNumber: string | null;
};

export type PortalResultFile = {
  id: string;
  contentType: string;
  byteSize: number;
  originalName: string | null;
  createdAt: string;
};

export type PortalDeskResult = {
  resultadoId: string;
  citaId: string;
  estudioTipoName: string;
  examLabel: string | null;
  dayLabel: string;
  status: CitaRow["status"];
  files: PortalResultFile[];
};

export type PortalAuthorization = {
  id: string;
  date: string | Date | null;
  service: string | null;
  provider: string | null;
  diagnosis: string | null;
  authorizedAmount: string | number | null;
  coverageAmount: string | number | null;
};

export type ClientResultadoBlob = {
  blob_pathname: string;
  content_type: string;
  original_name: string | null;
};

/**
 * A client sees a document when it is filed under them, or when it belongs to an invoice
 * they appear on and is not filed under another person.
 */
const OWNED_DOCUMENT = `
  (d.person_id = $1::uuid
   OR (d.person_id IS NULL
       AND d.invoice_id IN (SELECT invoice_id FROM avila.invoice_person WHERE person_id = $1::uuid)))
`;

export async function listClientDocuments(personId: string): Promise<PortalDocument[]> {
  if (!isUuid(personId)) return [];
  const rows = await sql().query(
    `SELECT d.id::text AS id, d.document_type::text AS document_type,
            d.upload_status::text AS upload_status, d.page_index, i.invoice_number
     FROM avila.document d
     LEFT JOIN avila.invoice i ON i.id = d.invoice_id
     WHERE ${OWNED_DOCUMENT}
     ORDER BY i.invoice_number NULLS FIRST, d.page_index, d.document_type`,
    [personId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    documentType: String(row.document_type),
    uploaded: row.upload_status === "uploaded",
    pageIndex: row.page_index == null ? null : Number(row.page_index),
    invoiceNumber: row.invoice_number == null ? null : String(row.invoice_number),
  }));
}

/** The file of one document, only if it is one of this client's own. */
export async function getClientDocumentBlob(personId: string, documentId: string): Promise<UploadedBlobRow | null> {
  if (!isUuid(personId) || !isUuid(documentId)) return null;
  const rows = await sql().query(
    `SELECT d.blob_url, d.blob_pathname, d.content_type, d.upload_status::text AS upload_status
     FROM avila.document d
     WHERE d.id = $2::uuid AND ${OWNED_DOCUMENT}`,
    [personId, documentId],
  );
  const row = rows[0] as UploadedBlobRow | undefined;
  if (!row || row.upload_status !== "uploaded") return null;
  return row;
}

function mapResultFile(row: Record<string, unknown>): PortalResultFile | null {
  if (typeof row.id !== "string" || typeof row.content_type !== "string") return null;
  const size = Number(row.byte_size);
  return {
    id: row.id,
    contentType: row.content_type,
    byteSize: Number.isFinite(size) ? size : 0,
    originalName: typeof row.original_name === "string" && row.original_name.trim() ? row.original_name.trim() : null,
    createdAt: typeof row.created_at === "string" ? row.created_at : row.created_at instanceof Date ? row.created_at.toISOString() : "",
  };
}

/** Desk result files that belong to this person. Staff department grants do not apply here. */
export async function listClientDeskResults(personId: string): Promise<PortalDeskResult[]> {
  if (!isUuid(personId)) return [];
  const db = sql();
  const rows = await db`
    SELECT r.id::text AS resultado_id,
           r.cita_id::text AS cita_id,
           t.name_es AS estudio_tipo_name,
           c.exam_label,
           c.status,
           to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day_label
    FROM avila.estudio_resultado r
    JOIN avila.cita c ON c.id = r.cita_id
    JOIN avila.estudio_tipo t ON t.code = r.estudio_tipo_code
    WHERE r.person_id = ${personId}::uuid
      AND c.person_id = ${personId}::uuid
    ORDER BY c.starts_at DESC
  `;
  const results = rows.flatMap((row) => {
    if (
      typeof row.resultado_id !== "string" ||
      typeof row.cita_id !== "string" ||
      typeof row.day_label !== "string" ||
      typeof row.status !== "string"
    ) {
      return [];
    }
    return [
      {
        resultadoId: row.resultado_id,
        citaId: row.cita_id,
        estudioTipoName: typeof row.estudio_tipo_name === "string" ? row.estudio_tipo_name : "Estudio",
        examLabel: typeof row.exam_label === "string" && row.exam_label ? row.exam_label : null,
        dayLabel: row.day_label,
        status: row.status as CitaRow["status"],
        files: [] as PortalResultFile[],
      },
    ];
  });
  if (results.length === 0) return [];
  const ids = results.map((row) => row.resultadoId);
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
  const byResultado = new Map<string, PortalResultFile[]>();
  for (const row of files) {
    const resultadoId = typeof row.resultado_id === "string" ? row.resultado_id : "";
    const file = mapResultFile(row);
    if (!resultadoId || !file) continue;
    const list = byResultado.get(resultadoId) ?? [];
    list.push(file);
    byResultado.set(resultadoId, list);
  }
  return results
    .map((row) => ({ ...row, files: byResultado.get(row.resultadoId) ?? [] }))
    .filter((row) => row.files.length > 0);
}

/** One result file, only when the signed-in person owns the result and the cita. */
export async function getClientResultadoBlob(personId: string, fileId: string): Promise<ClientResultadoBlob | null> {
  if (!isUuid(personId) || !isUuid(fileId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT a.blob_pathname, a.content_type, a.original_name
    FROM avila.estudio_resultado_archivo a
    JOIN avila.estudio_resultado r ON r.id = a.resultado_id
    JOIN avila.cita c ON c.id = r.cita_id
    WHERE a.id = ${fileId}::uuid
      AND r.person_id = ${personId}::uuid
      AND c.person_id = ${personId}::uuid
    LIMIT 1
  `;
  if (!row || typeof row.blob_pathname !== "string" || typeof row.content_type !== "string") return null;
  return {
    blob_pathname: row.blob_pathname,
    content_type: row.content_type,
    original_name: typeof row.original_name === "string" && row.original_name.trim() ? row.original_name.trim() : null,
  };
}

export async function listClientAuthorizations(personId: string): Promise<PortalAuthorization[]> {
  if (!isUuid(personId)) return [];
  const db = sql();
  const rows = await db`
    SELECT al.id::text AS id,
           coalesce(al.service_date, al.request_date) AS date,
           al.service_description,
           al.provider_name,
           al.diagnosis,
           al.authorized_amount,
           al.coverage_amount
    FROM avila.authorization_line al
    WHERE al.person_id = ${personId}::uuid
      AND al.duplicate_of IS NULL
    ORDER BY coalesce(al.service_date, al.request_date) DESC NULLS LAST, al.created_at DESC
  `;
  return rows.map((row) => ({
    id: String(row.id ?? ""),
    date: (row.date as string | Date | null) ?? null,
    service: row.service_description == null ? null : String(row.service_description),
    provider: row.provider_name == null ? null : String(row.provider_name),
    diagnosis: row.diagnosis == null ? null : String(row.diagnosis),
    authorizedAmount: (row.authorized_amount as string | number | null) ?? null,
    coverageAmount: (row.coverage_amount as string | number | null) ?? null,
  }));
}

/** Open citas stay upcoming even after the start time. Closed statuses go to history. */
export function splitClientCitas(citas: CitaRow[]): {
  upcoming: CitaRow[];
  history: CitaRow[];
  nextCita: CitaRow | null;
} {
  const upcoming = citas
    .filter((cita) => citaIsOpen(cita.status))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const history = citas
    .filter((cita) => !citaIsOpen(cita.status))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  return { upcoming, history, nextCita: upcoming[0] ?? null };
}

const EMPTY_PUBLISHED_CARE: PublishedConsultCare = {
  indicacion: null,
  tratamientos: [],
  estudios: [],
};

export type ClientCitaKind = "consulta" | "estudio";

export async function getClientCitaDetail(personId: string, citaId: string) {
  if (!isUuid(personId) || !isUuid(citaId)) return null;
  const cita = await getCita(citaId);
  if (!cita || cita.person_id !== personId) return null;
  const results = await listClientDeskResults(personId);
  const match = results.find((row) => row.citaId === cita.id);
  const kind: ClientCitaKind = cita.medico_id ? "consulta" : "estudio";

  let care: PublishedConsultCare = EMPTY_PUBLISHED_CARE;
  let planConsult: PublishedConsultRef | null = null;
  let orphanStudy = false;

  if (kind === "consulta") {
    care = (await getPublishedConsultCareForPerson(personId, cita.id)) ?? EMPTY_PUBLISHED_CARE;
    planConsult = { id: cita.id, dayLabel: cita.day_label, medicoName: cita.medico_name };
  } else {
    const parent = await findPublishedConsultForStudyCita(personId, cita.id);
    if (parent) {
      care = (await getPublishedConsultCareForPerson(personId, parent.id)) ?? EMPTY_PUBLISHED_CARE;
      planConsult = parent;
    } else {
      orphanStudy = true;
    }
  }

  return { cita, kind, files: match?.files ?? [], care, planConsult, orphanStudy };
}

export type { PublishedConsultCare, PublishedConsultRef };

/** Only the fields a client should read. Staff-only data (notes, history, reviews) is left out. */
export async function getClientPortal(personId: string) {
  const [detail, allCitas, documents, deskResults, authorizations, publishedPlanCitaIds] = await Promise.all([
    getPersonaDetail(personId),
    listCitasForPerson(personId),
    listClientDocuments(personId),
    listClientDeskResults(personId),
    listClientAuthorizations(personId),
    listPublishedPlanCitaIds(personId),
  ]);
  if (!detail) return null;

  const { upcoming, history, nextCita } = splitClientCitas(allCitas);
  const facturas = [...detail.facturaBlocks.values()].map((block) => ({
    id: block.id,
    title: block.title,
    roles: block.roles,
    account: block.account,
  }));

  return {
    person: {
      fullName: detail.person.full_name as string | null,
      identityLine: detail.identityLine,
      birthDate: detail.person.birth_date as string | Date | null,
      phone: detail.person.phone as string | null,
      address: detail.person.address as string | null,
    },
    family: {
      titulares: detail.titulares.map((p) => ({
        id: String(p.id),
        name: (p.full_name as string | null) ?? "Sin nombre",
        parentesco: (p.parentesco as string | null) ?? null,
      })),
      beneficiaries: detail.beneficiaries.map((p) => ({
        id: String(p.id),
        name: (p.full_name as string | null) ?? "Sin nombre",
        parentesco: (p.parentesco as string | null) ?? null,
      })),
    },
    citas: allCitas,
    upcomingCitas: upcoming,
    historyCitas: history,
    nextCita,
    publishedPlanCitaIds,
    facturas,
    authTotal: authorizations.length,
    authorizations,
    estudios: detail.estudios.map((e) => ({
      id: e.id,
      issueDate: e.issueDate,
      labels: [e.procedimientoName ?? e.serviceLabel].filter((label): label is string => Boolean(label)),
      hasResult: e.uploadStatus === "uploaded",
    })),
    deskResults,
    documents,
  };
}

export type ClientPortal = NonNullable<Awaited<ReturnType<typeof getClientPortal>>>;
