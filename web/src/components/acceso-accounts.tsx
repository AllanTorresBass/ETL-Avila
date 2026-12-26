import { ChevronDown, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import type { EstudioTipoOption } from "@/lib/estudio-desk-data";
import type { RoleRow } from "@/lib/role-data";
import type { StaffUserRow } from "@/lib/user-data";
import { cn } from "@/lib/utils";
import { createUser, updateUser } from "@/app/(reader)/usuarios/actions";
import { startImpersonation } from "@/app/impersonation-actions";

export const fieldClass =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground";

export const summaryClass =
  "flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden";

const primaryButton =
  "btn-green-gradient inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium text-white hover:opacity-90";

function initials(user: StaffUserRow): string {
  const source = (user.full_name || user.email).trim();
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function DepartmentFields({
  tipos,
  grants,
}: {
  tipos: EstudioTipoOption[];
  grants: { code: string; canManage: boolean }[];
}) {
  const byCode = new Map(grants.map((grant) => [grant.code, grant]));
  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-sm font-medium">Departamentos de estudios</legend>
      <p className="mt-1 text-xs font-normal text-muted-foreground">
        Super admin ve todos. El resto solo abre los departamentos marcados. Gestionar permite adjuntar el resultado.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {tipos.map((tipo) => {
          const grant = byCode.get(tipo.code);
          return (
            <li key={tipo.code} className="rounded-2xl border border-border bg-background px-3 py-2">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="dept"
                  value={tipo.code}
                  defaultChecked={Boolean(grant)}
                  className="size-4 accent-primary"
                />
                {tipo.name}
              </label>
              <label className="flex min-h-11 items-center gap-2 pl-6 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  name="dept_manage"
                  value={tipo.code}
                  defaultChecked={Boolean(grant?.canManage)}
                  className="size-4 accent-primary"
                />
                Gestionar resultados
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function Badges({ roleName, active, self }: { roleName: string; active: boolean; self: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">{roleName}</span>
      <span
        className={cn(
          "rounded-full px-2.5 py-1 text-xs font-medium",
          active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
        )}
      >
        {active ? "Activa" : "Inactiva"}
      </span>
      {self ? (
        <span className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Tú
        </span>
      ) : null}
    </span>
  );
}

export function NewAccountForm({
  roles,
  defaultRole,
  open,
  tipos,
}: {
  roles: RoleRow[];
  defaultRole: string;
  open: boolean;
  tipos: EstudioTipoOption[];
}) {
  return (
    <details className="group rounded-3xl border border-border bg-card shadow-sm" {...(open ? { open: true } : {})}>
      <summary className={summaryClass}>
        <span className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand/15 text-brand">
            <UserPlus aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-base font-semibold">Nueva cuenta</span>
            <span className="block text-sm text-muted-foreground">Da acceso a una persona del equipo</span>
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <form action={createUser} className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Nombre
          <input name="full_name" autoComplete="name" className={fieldClass} />
        </label>
        <label className="block text-sm font-medium">
          Correo
          <input name="email" type="email" required autoComplete="off" className={fieldClass} />
        </label>
        <label className="block text-sm font-medium">
          Contraseña
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">Mínimo 8 caracteres.</span>
        </label>
        <label className="block text-sm font-medium">
          Rol
          <select name="role" defaultValue={defaultRole} className={fieldClass}>
            {roles
              .filter((role) => role.active)
              .map((role) => (
                <option key={role.code} value={role.code}>
                  {role.name_es}
                </option>
              ))}
          </select>
        </label>
        <DepartmentFields tipos={tipos} grants={[]} />
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButton}>
            Crear cuenta
          </button>
        </div>
      </form>
    </details>
  );
}

export function AccountList({
  users,
  roles,
  actorId,
  activeSuperAdmins,
  canImpersonate = false,
  query = "",
  tipos,
}: {
  users: StaffUserRow[];
  roles: RoleRow[];
  actorId: string | number;
  activeSuperAdmins: number;
  canImpersonate?: boolean;
  query?: string;
  tipos: EstudioTipoOption[];
}) {
  if (users.length === 0) {
    return query ? (
      <EmptyState
        title={`Ninguna cuenta coincide con "${query}".`}
        hint="Prueba con otro nombre o correo, o quita los filtros."
        action={{ href: "/usuarios", label: "Ver todas las cuentas" }}
      />
    ) : (
      <EmptyState
        title="Nadie tiene este rol."
        hint="Crea una cuenta con este rol o vuelve a ver todas."
        action={{ href: "/usuarios", label: "Ver todas las cuentas" }}
      />
    );
  }
  const activeRoles = roles.filter((role) => role.active);
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      {users.map((user) => {
        const roleName = roles.find((role) => role.code === user.role)?.name_es ?? user.role;
        const self = String(user.id) === String(actorId);
        const lastAdmin = user.role === "super_admin" && user.active && activeSuperAdmins < 2;
        const lockActive = self || lastAdmin;
        return (
          <li key={user.id}>
            <details className="group">
              <summary className={cn(summaryClass, "hover:bg-muted/40")}>
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-sm font-semibold text-brand"
                  >
                    {initials(user)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{user.full_name || user.email}</span>
                    <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
                    {user.role === "super_admin" ? (
                      <span className="mt-1 block text-xs text-muted-foreground">Todos los departamentos</span>
                    ) : user.estudioTipos.length > 0 ? (
                      <span className="mt-1 block truncate text-xs text-muted-foreground">
                        {user.estudioTipos
                          .map((grant) => tipos.find((tipo) => tipo.code === grant.code)?.name ?? grant.code)
                          .join(" · ")}
                      </span>
                    ) : (
                      <span className="mt-1 block text-xs text-muted-foreground">Sin panel de estudios</span>
                    )}
                    <span className="mt-1.5 block sm:hidden">
                      <Badges roleName={roleName} active={user.active} self={self} />
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="hidden sm:block">
                    <Badges roleName={roleName} active={user.active} self={self} />
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                  <span className="sr-only">Editar cuenta</span>
                </span>
              </summary>
              <form action={updateUser} className="grid gap-4 border-t border-border bg-muted/30 p-5 sm:grid-cols-2">
                <input type="hidden" name="id" value={user.id} />
                {lastAdmin ? <input type="hidden" name="role" value="super_admin" /> : null}
                {lockActive ? <input type="hidden" name="active" value="1" /> : null}
                <label className="block text-sm font-medium">
                  Nombre
                  <input name="full_name" defaultValue={user.full_name || ""} className={fieldClass} />
                </label>
                <label className="block text-sm font-medium">
                  Correo
                  <input value={user.email} readOnly className={cn(fieldClass, "text-muted-foreground")} />
                </label>
                <label className="block text-sm font-medium">
                  Rol
                  <select
                    name={lastAdmin ? undefined : "role"}
                    defaultValue={user.role}
                    disabled={lastAdmin}
                    className={fieldClass}
                    aria-label={`Rol de ${user.email}`}
                  >
                    {activeRoles.map((role) => (
                      <option key={role.code} value={role.code} disabled={lastAdmin && role.code !== "super_admin"}>
                        {role.name_es}
                      </option>
                    ))}
                    {activeRoles.some((role) => role.code === user.role) ? null : (
                      <option value={user.role}>{roleName}</option>
                    )}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Nueva contraseña
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Dejar vacío para no cambiarla"
                    className={fieldClass}
                  />
                </label>
                <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    name={lockActive ? undefined : "active"}
                    value="1"
                    defaultChecked={user.active}
                    disabled={lockActive}
                    className="size-5 accent-primary"
                  />
                  Cuenta activa
                </label>
                <DepartmentFields tipos={tipos} grants={user.estudioTipos} />
                <div className="flex items-center sm:justify-end">
                  <button type="submit" className={primaryButton}>
                    Guardar cambios
                  </button>
                </div>
                {lockActive ? (
                  <p className="text-sm text-muted-foreground sm:col-span-2">
                    {self
                      ? "No puedes desactivar tu propia cuenta."
                      : "Tiene que quedar al menos un super admin activo."}
                  </p>
                ) : null}
              </form>
              {canImpersonate && user.active && !self ? (
                <form action={startImpersonation} className="border-t border-border bg-muted/30 px-5 py-4">
                  <input type="hidden" name="id" value={user.id} />
                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium hover:bg-secondary"
                  >
                    Entrar como esta cuenta
                  </button>
                </form>
              ) : null}
            </details>
          </li>
        );
      })}
    </ul>
  );
}
