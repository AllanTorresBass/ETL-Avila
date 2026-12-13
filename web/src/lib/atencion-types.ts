export type AtencionRow = {
  id: string;
  encounter_date: string | Date | null;
  report_kind: string;
  link_status: string;
  especialidad: string | null;
  especialidad_source: string | null;
  procedimiento: string | null;
  medico_id: string | null;
  medico_name: string | null;
  medico_title: string | null;
  person_id: string | null;
  person_name: string | null;
  invoice_id: string | null;
  invoice_number: string | null;
  primary_document_id: string;
  diagnosis_text: string | null;
  /** Present on the médico list, where the row can open a preview. */
  upload_status?: string | null;
  has_blob?: boolean | null;
  invoice_document_id?: string | null;
  invoice_upload_status?: string | null;
  invoice_has_blob?: boolean | null;
  person_document_id?: string | null;
  person_upload_status?: string | null;
  person_has_blob?: boolean | null;
};
