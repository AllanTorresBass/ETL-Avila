import {
  Activity,
  BarChart3,
  ClipboardCheck,
  FileCheck,
  FileStack,
  FileText,
  FlaskConical,
  Home,
  Layers,
  Receipt,
  Shield,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { can, type AppRole, type Permission } from "@/lib/access";

export interface Destination {
  href: string;
  label: string;
  /** One short, plain sentence that says what you will find there. */
  hint: string;
  permission: Permission;
  icon: LucideIcon;
}

export const INICIO: Destination = {
  href: "/",
  label: "Inicio",
  hint: "Lo más importante de hoy",
  permission: "read",
  icon: Home,
};
export const PERSONAS: Destination = {
  href: "/personas",
  label: "Personas",
  hint: "Titulares y beneficiarios",
  permission: "read",
  icon: Users,
};
export const FACTURAS: Destination = {
  href: "/facturas",
  label: "Facturas",
  hint: "Busca y abre facturas",
  permission: "read",
  icon: Receipt,
};
export const DOCUMENTOS: Destination = {
  href: "/documentos",
  label: "Documentos",
  hint: "Archivos escaneados",
  permission: "read",
  icon: FileStack,
};
export const POR_CONFIRMAR: Destination = {
  href: "/revision",
  label: "Por confirmar",
  hint: "Casos que esperan tu decisión",
  permission: "review",
  icon: ClipboardCheck,
};

export const AUTORIZACIONES: Destination = {
  href: "/autorizaciones",
  label: "Autorizaciones",
  hint: "Aprobaciones de las aseguradoras",
  permission: "read",
  icon: FileCheck,
};
export const MEDICOS: Destination = {
  href: "/medicos",
  label: "Médicos",
  hint: "Directorio de médicos",
  permission: "read",
  icon: Stethoscope,
};
export const ESTUDIOS: Destination = {
  href: "/estudios",
  label: "Estudios",
  hint: "Pruebas y exámenes",
  permission: "read",
  icon: FlaskConical,
};
export const ESPECIALIDADES: Destination = {
  href: "/especialidades",
  label: "Especialidades",
  hint: "Especialidades y sus médicos",
  permission: "read",
  icon: Layers,
};
export const NEGOCIO: Destination = {
  href: "/bi",
  label: "Resumen del negocio",
  hint: "Montos, tendencias y totales",
  permission: "read",
  icon: BarChart3,
};
export const INFORME: Destination = {
  href: "/informe",
  label: "Informe",
  hint: "Resumen listo para imprimir",
  permission: "read",
  icon: FileText,
};
export const ESTADO_DATOS: Destination = {
  href: "/etl",
  label: "Estado de los datos",
  hint: "Qué se cargó y qué falta revisar",
  permission: "read",
  icon: Activity,
};
export const ACCESO: Destination = {
  href: "/usuarios",
  label: "Cuentas del equipo",
  hint: "Quién puede entrar y qué puede hacer",
  permission: "manage_users",
  icon: Shield,
};

/** Always-visible destinations, in priority order. */
export const PRIMARY: Destination[] = [INICIO, PERSONAS, FACTURAS, DOCUMENTOS, POR_CONFIRMAR];

/** Everything else lives behind "Más", grouped by purpose. */
export const MORE_GROUPS: { id: string; label: string; items: Destination[] }[] = [
  { id: "seguros", label: "Seguros y clínica", items: [AUTORIZACIONES, MEDICOS, ESTUDIOS, ESPECIALIDADES] },
  { id: "resumenes", label: "Resúmenes", items: [NEGOCIO, INFORME, ESTADO_DATOS] },
];

export function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function primaryFor(role: AppRole) {
  return PRIMARY.filter((item) => can(role, item.permission));
}

export function moreGroupsFor(role: AppRole) {
  return MORE_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(role, item.permission)),
  })).filter((group) => group.items.length > 0);
}

export function moreIsCurrent(pathname: string, role: AppRole) {
  return moreGroupsFor(role).some((group) => group.items.some((item) => isCurrent(pathname, item.href)));
}
