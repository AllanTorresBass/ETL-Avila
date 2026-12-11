import {
  Activity,
  BarChart3,
  CalendarDays,
  CalendarPlus,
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
import { can, type Permission } from "@/lib/access";

export interface Destination {
  href: string;
  label: string;
  /** One short, plain sentence that says what you will find there. */
  hint: string;
  /** `null` means any signed-in user. */
  permission: Permission | null;
  icon: LucideIcon;
}

export const INICIO: Destination = {
  href: "/",
  label: "Inicio",
  hint: "Lo más importante de hoy",
  permission: null,
  icon: Home,
};
export const PERSONAS: Destination = {
  href: "/personas",
  label: "Personas",
  hint: "Titulares y beneficiarios",
  permission: "personas.read",
  icon: Users,
};
export const FACTURAS: Destination = {
  href: "/facturas",
  label: "Facturas",
  hint: "Busca y abre facturas",
  permission: "facturas.read",
  icon: Receipt,
};
export const DOCUMENTOS: Destination = {
  href: "/documentos",
  label: "Documentos",
  hint: "Archivos escaneados",
  permission: "documentos.read",
  icon: FileStack,
};
export const POR_CONFIRMAR: Destination = {
  href: "/revision",
  label: "Por confirmar",
  hint: "Casos que esperan tu decisión",
  permission: "revision.review",
  icon: ClipboardCheck,
};

export const CITAS: Destination = {
  href: "/citas",
  label: "Citas",
  hint: "Agenda y solicitudes de citas",
  permission: "citas.read",
  icon: CalendarDays,
};
export const NUEVA_CITA: Destination = {
  href: "/citas/nueva",
  label: "Nueva cita",
  hint: "Agendar a un paciente con un médico o servicio",
  permission: "citas.manage",
  icon: CalendarPlus,
};
export const AUTORIZACIONES: Destination = {
  href: "/autorizaciones",
  label: "Autorizaciones",
  hint: "Aprobaciones de las aseguradoras",
  permission: "autorizaciones.read",
  icon: FileCheck,
};
export const MEDICOS: Destination = {
  href: "/medicos",
  label: "Médicos",
  hint: "Directorio de médicos",
  permission: "medicos.read",
  icon: Stethoscope,
};
export const ESTUDIOS: Destination = {
  href: "/estudios",
  label: "Estudios",
  hint: "Pruebas y exámenes",
  permission: "estudios.read",
  icon: FlaskConical,
};
export const ESPECIALIDADES: Destination = {
  href: "/especialidades",
  label: "Especialidades",
  hint: "Especialidades y sus médicos",
  permission: "especialidades.read",
  icon: Layers,
};
export const NEGOCIO: Destination = {
  href: "/bi",
  label: "Resumen del negocio",
  hint: "Montos, tendencias y totales",
  permission: "paneles.read",
  icon: BarChart3,
};
export const INFORME: Destination = {
  href: "/informe",
  label: "Informe",
  hint: "Resumen listo para imprimir",
  permission: "paneles.read",
  icon: FileText,
};
export const ESTADO_DATOS: Destination = {
  href: "/etl",
  label: "Estado de los datos",
  hint: "Qué se cargó y qué falta revisar",
  permission: "paneles.read",
  icon: Activity,
};
export const ACCESO: Destination = {
  href: "/usuarios",
  label: "Cuentas del equipo",
  hint: "Quién puede entrar y qué puede hacer",
  permission: "users.manage",
  icon: Shield,
};

/** Always-visible destinations, in priority order. */
export const PRIMARY: Destination[] = [INICIO, PERSONAS, FACTURAS, DOCUMENTOS, POR_CONFIRMAR];

/** Everything else lives behind "Más", grouped by purpose. */
export const MORE_GROUPS: { id: string; label: string; items: Destination[] }[] = [
  { id: "agenda", label: "Agenda", items: [CITAS, NUEVA_CITA] },
  { id: "seguros", label: "Seguros y clínica", items: [AUTORIZACIONES, MEDICOS, ESTUDIOS, ESPECIALIDADES] },
  { id: "resumenes", label: "Resúmenes", items: [NEGOCIO, INFORME, ESTADO_DATOS] },
];

export function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function canSee(permissions: readonly string[], item: Destination) {
  return item.permission === null || can(permissions, item.permission);
}

export function primaryFor(permissions: readonly string[]) {
  return PRIMARY.filter((item) => canSee(permissions, item));
}

export function moreGroupsFor(permissions: readonly string[]) {
  return MORE_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canSee(permissions, item)),
  })).filter((group) => group.items.length > 0);
}

export function moreIsCurrent(pathname: string, permissions: readonly string[]) {
  return moreGroupsFor(permissions).some((group) => group.items.some((item) => isCurrent(pathname, item.href)));
}
