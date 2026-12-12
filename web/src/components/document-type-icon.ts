import { BadgeCheck, FileText, FlaskConical, IdCard, Receipt, ScanLine, Stethoscope, type LucideIcon } from "lucide-react";

const TYPE_ICONS: Record<string, LucideIcon> = {
  factura_fiscal: Receipt,
  informe_medico: Stethoscope,
  comprobante: BadgeCheck,
  documentos_identificacion: IdCard,
  cedula_identidad: IdCard,
  pasaporte: IdCard,
  carnet: IdCard,
  laboratorio: FlaskConical,
  imagenologia: ScanLine,
};

export function documentTypeIcon(documentType: string): LucideIcon {
  return TYPE_ICONS[documentType] ?? FileText;
}
