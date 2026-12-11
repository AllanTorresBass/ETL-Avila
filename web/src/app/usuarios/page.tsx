import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { AccesoMatrix } from "@/components/acceso-matrix";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listPermissionCatalog, listRoleGrants, listRoles } from "@/lib/role-data";
import { listStaffUsers } from "@/lib/user-data";
import { cn } from "@/lib/utils";
import { createRoleAction, createUser, deleteRoleAction, setRoleActiveAction, updateUser } from "./actions";

export const metadata: Metadata = {
  title: "Acceso · Ávila GPS",
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  datos: "Revisa el correo y el rol.",
  password: "La contraseña necesita entre 8 y 200 caracteres.",
  duplicate: "Ese correo ya tiene cuenta.",
  self: "No puedes desactivar tu propia cuenta.",
  last: "Tiene que quedar al menos un super admin activo.",
  rol: "Escribe un nombre de rol que todavía no exista.",
  sistema: "Ese rol del sistema no se puede borrar ni desactivar.",
  en_uso: "Ese rol todavía tiene cuentas. Desactívalo en lugar de borrarlo.",
  permiso: "Super admin conserva la gestión de cuentas y de roles.",
};

const fieldClass =
  "mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground";

const summaryClass =
  "flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden";

function accountCount(count: number): string {
  if (count === 0) return "Sin cuentas";
  return count === 1 ? "1 cuenta" : `${count} cuentas`;
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; ok?: string | string[]; rol?: string | string[] }>;
}) {
  const actor = await requirePermission("users.manage");
  const sp = await searchParams;
  const error = first(sp.error);
  const ok = first(sp.ok);
  const requestedRole = first(sp.rol);
  const [users, roles, catalog, grants] = await Promise.all([
    listStaffUsers(),
    listRoles(),
    listPermissionCatalog(),
    listRoleGrants(),
  ]);
  const activeRoles = roles.filter((role) => role.active);
  const canManageRoles = can(actor.permissions, "roles.manage");
  const selectedRole = roles.some((role) => role.code === requestedRole) ? requestedRole : "";
  const visibleUsers = selectedRole ? users.filter((user) => user.role === selectedRole) : users;
  const activeSuperAdmins = users.filter((user) => user.role === "super_admin" && user.active).length;
  const defaultNewRole = activeRoles.some((role) => role.code === selectedRole) ? selectedRole : "lector";
  const accountError = error === "datos" || error === "password" || error === "duplicate";
  const roleError = error === "rol";
  const okCopy =
    ok === "creada"
      ? "Cuenta creada."
      : ok === "rol"
        ? "Rol actualizado."
        : ok === "matriz"
          ? "Permisos guardados."
          : ok
            ? "Cuenta actualizada."
            : "";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Personal"
        title="Acceso"
        description="Cada cuenta tiene un rol. Los permisos prenden o apagan lo que ese rol puede hacer."
        help="Un rol es un nivel de permiso. Asigna a cada persona el rol que necesita para su trabajo y nada más; los permisos de cada rol se revisan en la matriz."
      />

      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[error]}
        </p>
      ) : null}
      {okCopy ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {okCopy}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link
          href="/usuarios"
          className={cn(
            "rounded-full px-4 py-2 text-xs font-medium",
            selectedRole ? "border border-border text-foreground" : "bg-brand/15 text-brand",
          )}
          aria-current={selectedRole ? undefined : "page"}
        >
          Todas
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        {roles.map((role) => {
          const selected = role.code === selectedRole;
          return (
            <article
              key={role.code}
              className={cn(
                "rounded-3xl border p-5 shadow-sm",
                selected ? "border-brand bg-brand/10" : "border-border bg-card",
              )}
            >
              <Link href={`/usuarios?rol=${role.code}`} className="block" aria-current={selected ? "page" : undefined}>
                <p className="text-sm font-medium">{role.name_es}</p>
                <p className="mt-1 text-sm text-muted-foreground">{role.description || "Rol del lector"}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {accountCount(role.user_count)}
                  {role.active ? "" : " · Inactivo"}
                </p>
              </Link>
              {canManageRoles && !role.system ? (
                <div className="mt-3 flex flex-wrap gap-3">
                  <form action={setRoleActiveAction}>
                    <input type="hidden" name="role" value={role.code} />
                    <input type="hidden" name="active" value={role.active ? "0" : "1"} />
                    <button type="submit" className="text-xs font-medium text-brand">
                      {role.active ? "Desactivar" : "Activar"}
                    </button>
                  </form>
                  {role.user_count === 0 ? (
                    <form action={deleteRoleAction}>
                      <input type="hidden" name="role" value={role.code} />
                      <button type="submit" className="text-xs font-medium text-brand">
                        Borrar
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Cuentas</h2>
        {visibleUsers.length === 0 ? (
          <EmptyState title="Nadie tiene este rol." hint="Crea una cuenta con este rol, o elige Todas." />
        ) : (
          visibleUsers.map((user) => {
            const roleName = roles.find((role) => role.code === user.role)?.name_es ?? user.role;
            const self = user.id === actor.id;
            const lastAdmin = user.role === "super_admin" && user.active && activeSuperAdmins < 2;
            const lockActive = self || lastAdmin;
            return (
              <details key={user.id} className="group rounded-3xl border border-border bg-card shadow-sm">
                <summary className={summaryClass}>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{user.full_name || user.email}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {user.email} · {roleName} · {user.active ? "Activa" : "Inactiva"}
                      {self ? " · Esta sesión" : ""}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <form action={updateUser} className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
                  <input type="hidden" name="id" value={user.id} />
                  {lastAdmin ? <input type="hidden" name="role" value="super_admin" /> : null}
                  {lockActive ? <input type="hidden" name="active" value="1" /> : null}
                  <label className="block text-xs font-medium text-muted-foreground">
                    Nombre
                    <input name="full_name" defaultValue={user.full_name || ""} className={fieldClass} />
                  </label>
                  <label className="block text-xs font-medium text-muted-foreground">
                    Correo
                    <input value={user.email} readOnly className={`${fieldClass} text-muted-foreground`} />
                  </label>
                  <label className="block text-xs font-medium text-muted-foreground">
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
                  <label className="block text-xs font-medium text-muted-foreground">
                    Nueva contraseña
                    <input
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Sin cambio"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name={lockActive ? undefined : "active"}
                      value="1"
                      defaultChecked={user.active}
                      disabled={lockActive}
                      className="size-4 accent-primary"
                    />
                    Activa
                  </label>
                  <div className="flex items-end">
                    <button type="submit" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                      Guardar
                    </button>
                  </div>
                  {lastAdmin ? (
                    <p className="text-sm text-muted-foreground sm:col-span-2">
                      Tiene que quedar al menos un super admin activo.
                    </p>
                  ) : null}
                </form>
              </details>
            );
          })
        )}
      </section>

      <details
        className="group rounded-3xl border border-border bg-card shadow-sm"
        {...(accountError ? { open: true } : {})}
      >
        <summary className={summaryClass}>
          <span className="text-lg font-medium">Nueva cuenta</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <form action={createUser} className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
          <label className="block text-xs font-medium text-muted-foreground">
            Nombre
            <input name="full_name" autoComplete="name" className={fieldClass} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Correo
            <input name="email" type="email" required autoComplete="off" className={fieldClass} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Contraseña
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className={fieldClass} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Rol
            <select name="role" defaultValue={defaultNewRole} className={fieldClass} aria-label="Rol">
              {activeRoles.map((role) => (
                <option key={role.code} value={role.code}>
                  {role.name_es}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
              Crear cuenta
            </button>
          </div>
        </form>
      </details>

      {canManageRoles ? (
        <>
          <details
            className="group rounded-3xl border border-border bg-card shadow-sm"
            {...(roleError ? { open: true } : {})}
          >
            <summary className={summaryClass}>
              <span className="text-lg font-medium">Nuevo rol</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <form action={createRoleAction} className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
              <label className="block text-xs font-medium text-muted-foreground">
                Nombre
                <input name="name" required className={fieldClass} />
              </label>
              <label className="flex items-center gap-2 text-sm sm:mt-6">
                <input type="checkbox" name="copy" value="lector" className="size-4 accent-primary" />
                Empezar con los permisos de Lector
              </label>
              <div>
                <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
                  Crear rol
                </button>
              </div>
            </form>
          </details>
          <AccesoMatrix
            roles={roles.map((role) => ({ code: role.code, name_es: role.name_es }))}
            catalog={catalog}
            grants={grants}
            actorRole={actor.role}
            lockOwnRolesManage={canManageRoles}
          />
        </>
      ) : null}
    </div>
  );
}
