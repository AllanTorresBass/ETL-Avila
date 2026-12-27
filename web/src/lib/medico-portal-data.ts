import { isUuid } from "@/lib/client-data";
import {
  listCitasForMedicoDay,
  listCitasForMedicoWindow,
  parseCitaDateWindow,
  todayInCaracas,
  type CitaDateWindow,
  type CitaRow,
  type DayCounts,
} from "@/lib/cita-data";
import type { UploadedBlobRow } from "@/lib/document-blob-data";
import { sql } from "@/lib/db";
import { isOpenOrdenItem, listOrdenesForMedico, type OrdenView } from "@/lib/estudio-orden-data";
import {
  getMedicoDetail,
  queryMedicoAtenciones,
  type AtencionRow,
  type MedicoEspecialidadRow,
  type MedicoPatientRow,
} from "@/lib/medico-data";

export type MedicoPortalPatient = {
  personId: string;
  fullName: string;
  especialidad: string | null;
  atenciones: number;
  lastSeen: string | Date | null;
};

export type MedicoPortal = {
  medico: {
    id: string;
    title: string | null;
    fullName: string;
    mpps: string | null;
    colegioNumber: string | null;
    rif: string | null;
    phone: string | null;
    consultorioAddress: string | null;
    scheduleText: string | null;
    degree: string | null;
    degreeUniversity: string | null;
  };
  especialidades: MedicoEspecialidadRow[];
  stats: {
    atenciones: number;
    pacientes: number;
    facturas: number;
    firstSeen: string | Date | null;
    lastSeen: string | Date | null;
  };
  patients: MedicoPortalPatient[];
  informes: { rows: AtencionRow[]; page: number; total: number };
  otras: { rows: AtencionRow[]; page: number; total: number };
  citas: { window: CitaDateWindow; rows: CitaRow[]; counts: DayCounts };
  citasHoy: number;
  ordenes: OrdenView[];
  ordenesAbiertas: number;
  ordenCounts: Record<string, number>;
};

/** Portal payload for the signed-in doctor. Id comes from the session only. */
export async function getMedicoPortal(
  medicoId: string,
  options?: {
    informesPage?: number;
    otrasPage?: number;
    pageSize?: number;
    citaDia?: string;
    citaDesde?: string;
    citaHasta?: string;
  },
): Promise<MedicoPortal | null> {
  if (!isUuid(medicoId)) return null;
  const pageSize = options?.pageSize ?? 20;
  const citaWindow = parseCitaDateWindow({
    dia: options?.citaDia,
    desde: options?.citaDesde,
    hasta: options?.citaHasta,
  });
  const today = todayInCaracas();
  const detail = await getMedicoDetail(medicoId, { includeAtenciones: false });
  if (!detail || detail.medico.merged_into) return null;

  const [informes, otras, citas, citasToday, ordenes] = await Promise.all([
    queryMedicoAtenciones(medicoId, "informe", options?.informesPage ?? 1, pageSize),
    queryMedicoAtenciones(medicoId, "other", options?.otrasPage ?? 1, pageSize),
    listCitasForMedicoWindow(medicoId, citaWindow.desde, citaWindow.hasta),
    citaWindow.desde === today && citaWindow.hasta === today
      ? null
      : listCitasForMedicoDay(medicoId, today),
    listOrdenesForMedico(medicoId),
  ]);
  if (!informes || !otras) return null;
  const hoyCounts =
    citaWindow.desde === today && citaWindow.hasta === today ? citas.counts : citasToday?.counts;
  const ordenCounts: Record<string, number> = {};
  let ordenesAbiertas = 0;
  for (const orden of ordenes) {
    ordenCounts[orden.consultCitaId] = (ordenCounts[orden.consultCitaId] ?? 0) + orden.items.length;
    ordenesAbiertas += orden.items.filter(isOpenOrdenItem).length;
  }

  const m = detail.medico;
  return {
    medico: {
      id: String(m.id),
      title: typeof m.title === "string" ? m.title : null,
      fullName: String(m.full_name),
      mpps: typeof m.mpps === "string" ? m.mpps : null,
      colegioNumber: typeof m.colegio_number === "string" ? m.colegio_number : null,
      rif: typeof m.rif === "string" ? m.rif : null,
      phone: typeof m.phone === "string" ? m.phone : null,
      consultorioAddress: typeof m.consultorio_address === "string" ? m.consultorio_address : null,
      scheduleText: typeof m.schedule_text === "string" ? m.schedule_text : null,
      degree: typeof m.degree === "string" ? m.degree : null,
      degreeUniversity: typeof m.degree_university === "string" ? m.degree_university : null,
    },
    especialidades: detail.especialidades,
    stats: detail.stats,
    patients: (detail.patients as MedicoPatientRow[]).map((p) => ({
      personId: p.person_id,
      fullName: p.full_name || "Sin nombre",
      especialidad: p.especialidad,
      atenciones: p.atenciones,
      lastSeen: p.last_seen,
    })),
    informes,
    otras,
    citas: { window: citaWindow, rows: citas.rows, counts: citas.counts },
    citasHoy: hoyCounts?.active ?? 0,
    ordenes,
    ordenesAbiertas,
    ordenCounts,
  };
}

/**
 * Streams a document only when it is the primary page of an atención for this doctor.
 * Invoice and identity scans stay off the doctor portal API.
 */
export async function getMedicoDocumentBlob(
  medicoId: string,
  documentId: string,
): Promise<UploadedBlobRow | null> {
  if (!isUuid(medicoId) || !isUuid(documentId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT d.blob_url, d.blob_pathname, d.content_type, d.upload_status::text AS upload_status
    FROM avila.document d
    JOIN avila.atencion a ON a.primary_document_id = d.id
    JOIN avila.medico m ON m.id = a.medico_id
    WHERE d.id = ${documentId}::uuid
      AND a.link_status <> 'duplicate'
      AND coalesce(m.merged_into, m.id) = ${medicoId}::uuid
    LIMIT 1
  `;
  const doc = row as UploadedBlobRow | undefined;
  if (!doc || doc.upload_status !== "uploaded") return null;
  return doc;
}
