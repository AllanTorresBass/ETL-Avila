import {
  Activity,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  ClipboardList,
  FileCheck,
  FileStack,
  FileText,
  FlaskConical,
  Globe,
  Home,
  Layers,
  Receipt,
  Shield,
  Stethoscope,
  UserRound,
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
  /** When true, the study desk also needs a department grant or super admin. */
  desk?: boolean;
}

export interface NavCounts {
  citas: number;
  reviews: number;
}

export const EMPTY_NAV_COUNTS: NavCounts = { citas: 0, reviews: 0 };

export const INICIO: Destination = {
  href: "/inicio",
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
  permission: "citas.read",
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
export const MESA_ESTUDIOS: Destination = {
  href: "/estudios/mesa",
  label: "Panel de estudios",
  hint: "Citas y resultados de tu departamento",
  permission: "estudios.read",
  icon: ClipboardList,
  desk: true,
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
export const CONTENIDO: Destination = {
  href: "/contenido",
  label: "Sitio público",
  hint: "Textos y catálogos que ve el visitante",
  permission: "contenido.manage",
  icon: Globe,
};

export const ACCESO: Destination = {
  href: "/usuarios",
  label: "Cuentas del equipo",
  hint: "Quién puede entrar y qué puede hacer",
  permission: "users.manage",
  icon: Shield,
};

export const PERFIL: Destination = {
  href: "/perfil",
  label: "Mi perfil",
  hint: "Tus datos, seguridad y permisos",
  permission: null,
  icon: UserRound,
};

export interface NavLink {
  kind: "link";
  item: Destination;
}

export interface NavMenu {
  kind: "menu";
  id: string;
  label: string;
  icon: LucideIcon;
  groups: { label?: string; items: Destination[] }[];
}

export type NavEntry = NavLink | NavMenu;

/**
 * Daily work stays pinned. Catalogs, billing extras, reports, and admin sit in
 * quieter groups so the rail stays scannable.
 */
export const NAV: NavEntry[] = [
  { kind: "link", item: INICIO },
  { kind: "link", item: PERSONAS },
  { kind: "link", item: CITAS },
  { kind: "link", item: POR_CONFIRMAR },
  { kind: "link", item: FACTURAS },
  {
    kind: "menu",
    id: "clinica",
    label: "Clínica",
    icon: Stethoscope,
    groups: [{ items: [MEDICOS, ESPECIALIDADES, ESTUDIOS, MESA_ESTUDIOS] }],
  },
  {
    kind: "menu",
    id: "facturacion",
    label: "Facturación",
    icon: FileCheck,
    groups: [{ items: [AUTORIZACIONES, DOCUMENTOS] }],
  },
  {
    kind: "menu",
    id: "reportes",
    label: "Reportes",
    icon: BarChart3,
    groups: [{ items: [NEGOCIO, INFORME, ESTADO_DATOS] }],
  },
  {
    kind: "menu",
    id: "administracion",
    label: "Administración",
    icon: Shield,
    groups: [{ items: [CONTENIDO, ACCESO] }],
  },
];

/** Bottom-bar candidates on phones, in priority order; the first four the person can open are shown. */
const MOBILE_TAB_CANDIDATES: Destination[] = [INICIO, PERSONAS, CITAS, POR_CONFIRMAR, FACTURAS];
export const MOBILE_TAB_COUNT = 4;

export function isCurrent(pathname: string, href: string) {
  if (href === "/inicio") return pathname === "/inicio";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function canSee(permissions: readonly string[], item: Destination, estudioDesk = false) {
  if (item.desk && !estudioDesk) return false;
  return item.permission === null || can(permissions, item.permission);
}

/**
 * What this person can open. Menus with nothing visible disappear, and a menu
 * left with a single destination becomes a plain link.
 */
export function navFor(permissions: readonly string[], estudioDesk = false): NavEntry[] {
  const entries: NavEntry[] = [];
  for (const entry of NAV) {
    if (entry.kind === "link") {
      if (canSee(permissions, entry.item, estudioDesk)) entries.push(entry);
      continue;
    }
    const groups = entry.groups
      .map((group) => ({ ...group, items: group.items.filter((item) => canSee(permissions, item, estudioDesk)) }))
      .filter((group) => group.items.length > 0);
    const total = groups.reduce((count, group) => count + group.items.length, 0);
    if (total === 0) continue;
    if (total === 1) {
      entries.push({ kind: "link", item: groups[0].items[0] });
      continue;
    }
    entries.push({ ...entry, groups });
  }
  return entries;
}

export function destinationsOf(entry: NavEntry): Destination[] {
  return entry.kind === "link" ? [entry.item] : entry.groups.flatMap((group) => group.items);
}

/**
 * The single destination that matches the address best. "/citas/nueva" matches
 * Citas unless Nueva cita is also in the list, in which case the longer address wins.
 */
export function activeHrefFor(pathname: string, entries: readonly NavEntry[]): string | null {
  let best: string | null = null;
  for (const entry of entries) {
    for (const item of destinationsOf(entry)) {
      if (!isCurrent(pathname, item.href)) continue;
      if (best === null || item.href.length > best.length) best = item.href;
    }
  }
  if (best === null && isCurrent(pathname, NUEVA_CITA.href)) return CITAS.href;
  return best;
}

export function entryIsActive(entry: NavEntry, activeHref: string | null) {
  return activeHref !== null && destinationsOf(entry).some((item) => item.href === activeHref);
}

export function mobileTabsFor(permissions: readonly string[]) {
  return MOBILE_TAB_CANDIDATES.filter((item) => canSee(permissions, item)).slice(0, MOBILE_TAB_COUNT);
}

/** Sections for the phone drawer, matching the desktop rail groups. */
export function drawerSectionsFor(permissions: readonly string[], estudioDesk = false) {
  const entries = navFor(permissions, estudioDesk);
  const sections: { id: string; label: string; items: Destination[] }[] = [];
  const links = entries.flatMap((entry) => (entry.kind === "link" ? [entry.item] : []));
  if (links.length > 0) sections.push({ id: "hoy", label: "Hoy", items: links });
  for (const entry of entries) {
    if (entry.kind !== "menu") continue;
    entry.groups.forEach((group, index) => {
      sections.push({ id: `${entry.id}-${index}`, label: group.label ?? entry.label, items: group.items });
    });
  }
  return sections;
}

export function paletteDestinationsFor(permissions: readonly string[], estudioDesk = false): Destination[] {
  const items = navFor(permissions, estudioDesk).flatMap((entry) => destinationsOf(entry));
  if (canSee(permissions, NUEVA_CITA, estudioDesk)) items.push(NUEVA_CITA);
  items.push(PERFIL);
  return items;
}

export function badgeCountFor(href: string, counts: NavCounts): number {
  if (href === CITAS.href) return counts.citas;
  if (href === POR_CONFIRMAR.href) return counts.reviews;
  return 0;
}

export function navBadgeLabel(count: number): string {
  if (count <= 0) return "";
  return count > 99 ? "99+" : String(count);
}
