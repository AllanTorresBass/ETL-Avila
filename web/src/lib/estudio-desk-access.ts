import type { SessionUser } from "@/lib/session-db";

export type EstudioTipoGrant = {
  code: string;
  canManage: boolean;
};

export function isEstudioDeskAdmin(user: Pick<SessionUser, "role">): boolean {
  return user.role === "super_admin";
}

export function hasEstudioDesk(user: Pick<SessionUser, "role" | "estudioTipos">): boolean {
  return isEstudioDeskAdmin(user) || user.estudioTipos.length > 0;
}

export function canReadEstudioTipo(
  user: Pick<SessionUser, "role" | "estudioTipos">,
  code: string,
): boolean {
  if (!code) return false;
  if (isEstudioDeskAdmin(user)) return true;
  return user.estudioTipos.some((grant) => grant.code === code);
}

export function canManageEstudioTipo(
  user: Pick<SessionUser, "role" | "estudioTipos">,
  code: string,
): boolean {
  if (!code) return false;
  if (isEstudioDeskAdmin(user)) return true;
  return user.estudioTipos.some((grant) => grant.code === code && grant.canManage);
}

export function visibleEstudioTipos<T extends { code: string }>(
  user: Pick<SessionUser, "role" | "estudioTipos">,
  tipos: readonly T[],
): T[] {
  if (isEstudioDeskAdmin(user)) return [...tipos];
  const allowed = new Set(user.estudioTipos.map((grant) => grant.code));
  return tipos.filter((tipo) => allowed.has(tipo.code));
}
