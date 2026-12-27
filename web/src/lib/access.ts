export const PERMISSIONS = [
  "personas.read",
  "facturas.read",
  "autorizaciones.read",
  "documentos.read",
  "medicos.read",
  "estudios.read",
  "especialidades.read",
  "paneles.read",
  "revision.review",
  "citas.read",
  "citas.manage",
  "users.manage",
  "roles.manage",
  "users.impersonate",
  "contenido.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const SYSTEM_ROLES = ["super_admin", "revisor", "lector"] as const;

export const ACCESS_ROLE_LABELS: Record<(typeof SYSTEM_ROLES)[number], string> = {
  super_admin: "Super admin",
  revisor: "Revisor",
  lector: "Lector",
};

export const ACCESS_ROLE_HINTS: Record<(typeof SYSTEM_ROLES)[number], string> = {
  super_admin: "Lectura, revisión, citas y cuentas",
  revisor: "Lectura, revisión y citas",
  lector: "Solo lectura",
};

const READER_GATES = [
  { prefix: "/api/v1/usuarios", gate: "users.manage" },
  { prefix: "/usuarios", gate: "users.manage" },
  { prefix: "/api/v1/revision", gate: "revision.review" },
  { prefix: "/revision", gate: "revision.review" },
  { prefix: "/api/v1/citas", gate: "citas.read" },
  { prefix: "/citas", gate: "citas.read" },
  { prefix: "/api/blob", gate: "documentos.read" },
  { prefix: "/api/v1/documentos", gate: "documentos.read" },
  { prefix: "/documentos", gate: "documentos.read" },
  { prefix: "/api/v1/personas", gate: "personas.read" },
  { prefix: "/personas", gate: "personas.read" },
  { prefix: "/api/v1/facturas", gate: "facturas.read" },
  { prefix: "/facturas", gate: "facturas.read" },
  { prefix: "/api/v1/autorizaciones", gate: "autorizaciones.read" },
  { prefix: "/autorizaciones", gate: "autorizaciones.read" },
  { prefix: "/api/v1/medicos", gate: "medicos.read" },
  { prefix: "/medicos", gate: "medicos.read" },
  { prefix: "/api/v1/estudios", gate: "estudios.read" },
  { prefix: "/api/estudio-resultado", gate: "estudios.read" },
  { prefix: "/estudios", gate: "estudios.read" },
  { prefix: "/api/v1/especialidades", gate: "especialidades.read" },
  { prefix: "/especialidades", gate: "especialidades.read" },
  { prefix: "/api/v1/informe", gate: "paneles.read" },
  { prefix: "/informe", gate: "paneles.read" },
  { prefix: "/api/v1/bi", gate: "paneles.read" },
  { prefix: "/bi", gate: "paneles.read" },
  { prefix: "/api/v1/etl", gate: "paneles.read" },
  { prefix: "/etl", gate: "paneles.read" },
  { prefix: "/api/v1/cuentas", gate: "cuentas" },
  { prefix: "/contenido", gate: "contenido.manage" },
  { prefix: "/api/contenido", gate: "contenido.manage" },
] as const;

type PathGate = Permission | "cuentas" | "session";

const HOME_CANDIDATES = ["/etl", "/personas", "/facturas", "/citas", "/usuarios"] as const;

export const READER_ENTRY_PATHS = [
  "/inicio",
  "/forbidden",
  "/perfil",
  "/etl",
  "/bi",
  "/informe",
  "/personas",
  "/personas/00000000-0000-0000-0000-000000000000",
  "/facturas",
  "/facturas/00000000-0000-0000-0000-000000000000",
  "/autorizaciones",
  "/autorizaciones/00000000-0000-0000-0000-000000000000",
  "/medicos",
  "/medicos/00000000-0000-0000-0000-000000000000",
  "/estudios",
  "/estudios/catalogo",
  "/estudios/mesa",
  "/estudios/mesa/00000000-0000-0000-0000-000000000000",
  "/especialidades",
  "/documentos",
  "/documentos/00000000-0000-0000-0000-000000000000",
  "/revision",
  "/usuarios",
  "/contenido",
  "/contenido/vista-previa",
  "/contenido/contacto",
  "/contenido/inicio",
  "/contenido/nosotros",
  "/contenido/servicios",
  "/contenido/equipo",
  "/contenido/aliados",
  "/contenido/formularios",
  "/citas",
  "/citas/nueva",
  "/citas/00000000-0000-0000-0000-000000000000",
  "/api/v1/personas",
  "/api/v1/personas/00000000-0000-0000-0000-000000000000",
  "/api/v1/facturas",
  "/api/v1/facturas/00000000-0000-0000-0000-000000000000",
  "/api/v1/autorizaciones",
  "/api/v1/autorizaciones/00000000-0000-0000-0000-000000000000",
  "/api/v1/medicos",
  "/api/v1/medicos/00000000-0000-0000-0000-000000000000",
  "/api/v1/estudios",
  "/api/v1/especialidades",
  "/api/v1/informe",
  "/api/v1/bi",
  "/api/v1/etl",
  "/api/v1/cuentas",
  "/api/v1/documentos",
  "/api/v1/documentos/00000000-0000-0000-0000-000000000000",
  "/api/v1/revision",
  "/api/v1/revision/00000000-0000-0000-0000-000000000000",
  "/api/v1/usuarios",
  "/api/v1/usuarios/00000000-0000-0000-0000-000000000000",
  "/api/blob/00000000-0000-0000-0000-000000000000",
  "/api/estudio-resultado/00000000-0000-0000-0000-000000000000",
  "/api/v1/citas",
  "/api/contenido/foto",
] as const;

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && (PERMISSIONS as readonly string[]).includes(value);
}

export function can(permissions: readonly string[], permission: Permission): boolean {
  return permissions.includes(permission);
}

export function roleCodeFromName(name: string): string {
  const folded = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  if (!/^[a-z][a-z0-9_]{0,39}$/.test(folded)) return "";
  return folded;
}

export function lockedRolePermissions(roleCode: string): Permission[] {
  if (roleCode === "super_admin") return ["users.manage", "roles.manage", "users.impersonate"];
  return [];
}

export function permissionForPath(pathname: string): PathGate | null {
  if (pathname === "/inicio" || pathname === "/forbidden") return "session";
  if (pathname === "/perfil" || pathname.startsWith("/perfil/")) return "session";
  if (pathname.startsWith("/api/avatar/")) return "session";
  if (pathname === "/api/notifications") return "session";
  const match = READER_GATES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  );
  return match ? match.gate : null;
}

export function canAccessPath(permissions: readonly string[], pathname: string): boolean {
  const gate = permissionForPath(pathname);
  if (gate === "session") return true;
  if (gate === "cuentas") return can(permissions, "facturas.read") || can(permissions, "paneles.read");
  if (gate === null) return false;
  return can(permissions, gate);
}

export function landingPath(permissions: readonly string[]): string {
  return HOME_CANDIDATES.find((path) => canAccessPath(permissions, path)) ?? "/forbidden";
}

export function uncoveredReaderPaths(paths: readonly string[]): string[] {
  return paths.filter((path) => permissionForPath(path) === null);
}

export const CITA_STATUSES = ["solicitada", "confirmada", "realizada", "cancelada", "no_asistio"] as const;
export type CitaStatus = (typeof CITA_STATUSES)[number];

const CITA_MOVES: Record<CitaStatus, readonly CitaStatus[]> = {
  solicitada: ["confirmada", "cancelada", "no_asistio", "realizada"],
  confirmada: ["cancelada", "no_asistio", "realizada"],
  realizada: [],
  cancelada: [],
  no_asistio: [],
};

export function canMoveCitaStatus(from: CitaStatus, to: CitaStatus): boolean {
  return CITA_MOVES[from].includes(to);
}
