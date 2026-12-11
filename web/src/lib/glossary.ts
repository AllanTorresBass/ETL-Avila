import type { GlossaryEntry } from "@/components/help-note";

const TERMS = {
  etl: {
    term: "ETL o pipeline",
    meaning: "El proceso automático que lee los documentos escaneados y los convierte en datos ordenados.",
  },
  titular: {
    term: "Titular",
    meaning: "La persona a cuyo nombre está la cuenta o el contrato. Es quien figura como responsable de la factura.",
  },
  beneficiario: {
    term: "Beneficiario",
    meaning: "La persona que recibe la atención. Puede ser distinta del titular.",
  },
  vinculo: {
    term: "Vínculo",
    meaning: "La conexión entre dos datos, por ejemplo una autorización con su factura o una factura con su titular.",
  },
  revision: {
    term: "Cola de revisión",
    meaning: "Casos dudosos que el sistema no pudo decidir solo. Una persona debe confirmarlos.",
  },
  blob: {
    term: "Blob",
    meaning: "El almacén en la nube donde se guardan las imágenes de los documentos.",
  },
  autorizacion: {
    term: "Autorización",
    meaning: "El visto bueno previo para un servicio o tratamiento. Cada línea es un servicio autorizado.",
  },
  procedencia: {
    term: "Procedencia y confianza",
    meaning: "De qué documento salió un dato y qué tan seguro está el sistema de haberlo leído bien.",
  },
  periodo: {
    term: "Periodo",
    meaning: "El rango de fechas elegido arriba. Se compara con el periodo anterior para saber si algo sube o baja.",
  },
  ticket: {
    term: "Ticket promedio",
    meaning: "Lo que cuesta, en promedio, una factura.",
  },
  usd: {
    term: "Monto USD leído",
    meaning: "Importe en dólares que el sistema logró leer de la factura. Si falta, esa factura no suma dinero a los totales.",
  },
  mpps: {
    term: "MPPS",
    meaning: "Número de registro del médico ante el Ministerio de Salud.",
  },
  estudio: {
    term: "Estudio",
    meaning: "Un examen o prueba, como un laboratorio o una imagen. No incluye la consulta.",
  },
} satisfies Record<string, GlossaryEntry>;

export const ETL_GLOSSARY: GlossaryEntry[] = [
  TERMS.etl,
  TERMS.titular,
  TERMS.beneficiario,
  TERMS.vinculo,
  TERMS.revision,
  TERMS.blob,
  TERMS.procedencia,
];

export const BI_GLOSSARY: GlossaryEntry[] = [
  TERMS.periodo,
  TERMS.usd,
  TERMS.ticket,
  TERMS.autorizacion,
  TERMS.vinculo,
];

export const INFORME_GLOSSARY: GlossaryEntry[] = [
  TERMS.periodo,
  TERMS.usd,
  TERMS.titular,
  TERMS.beneficiario,
  TERMS.vinculo,
  TERMS.revision,
  TERMS.autorizacion,
  TERMS.estudio,
  TERMS.mpps,
  TERMS.blob,
];
