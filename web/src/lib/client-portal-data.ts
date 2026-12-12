import { sql } from "@/lib/db";
import { isUuid } from "@/lib/client-data";
import { listCitasForPerson, orderCitasForDossier, type CitaRow } from "@/lib/cita-data";
import type { UploadedBlobRow } from "@/lib/document-blob-data";
import { getPersonaDetail } from "@/lib/persona-data";

export type PortalDocument = {
  id: string;
  documentType: string;
  uploaded: boolean;
  pageIndex: number | null;
  invoiceNumber: string | null;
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

/** Only the fields a client should read. Staff-only data (notes, history, reviews) is left out. */
export async function getClientPortal(personId: string) {
  const [detail, allCitas, documents] = await Promise.all([
    getPersonaDetail(personId),
    listCitasForPerson(personId),
    listClientDocuments(personId),
  ]);
  if (!detail) return null;

  const citas: CitaRow[] = orderCitasForDossier(allCitas);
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
    citas,
    facturas,
    authTotal: detail.authTotal,
    authorizations: detail.lines.map((line) => ({
      id: line.id,
      date: (line.service_date ?? line.request_date) as string | Date | null,
      service: line.service_description,
      provider: line.provider_name,
      diagnosis: line.diagnosis,
      authorizedAmount: line.authorized_amount as string | number | null,
      coverageAmount: line.coverage_amount as string | number | null,
    })),
    estudios: detail.estudios.map((e) => ({
      id: e.id,
      issueDate: e.issueDate,
      labels: [e.procedimientoName ?? e.serviceLabel].filter((label): label is string => Boolean(label)),
      hasResult: e.uploadStatus === "uploaded",
    })),
    documents,
  };
}

export type ClientPortal = NonNullable<Awaited<ReturnType<typeof getClientPortal>>>;
