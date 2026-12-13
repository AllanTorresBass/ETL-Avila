export const REPORT_KIND_LABELS: Record<string, string> = {
  informe: "Informe médico",
  orden: "Orden",
  laboratorio: "Laboratorio",
  imagen: "Imagenología",
};

export const LINK_STATUS_LABELS: Record<string, string> = {
  complete: "Completa",
  partial: "Parcial",
  review: "En revisión",
  unmatched: "Sin vínculo",
  duplicate: "Duplicada",
};

export const ESPECIALIDAD_SOURCE_LABELS: Record<string, string> = {
  label: "Etiqueta del informe",
  doctor_title: "Sello del médico",
  report_title: "Título del informe",
  fiscal_line: "Línea de la factura",
  auth_line: "Autorización",
  medico_primary: "Especialidad del médico",
  procedure: "Procedimiento",
  review: "Revisión",
};
