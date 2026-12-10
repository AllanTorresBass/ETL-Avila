import type { Metadata } from "next";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listPermissionCatalog, listRoleGrants, listRoles } from "@/lib/role-data";
import { listStaffUsers } from "@/lib/user-data";
import { PageHeader } from "@/components/page-header";
import { createRoleAction, createUser, deleteRoleAction, saveRoleAction, setRoleActiveAction, updateUser } from "./actions";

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

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const actor = await requirePermission("users.manage");
  const sp = await searchParams;
  const [users, roles, catalog, grants] = await Promise.all([
    listStaffUsers(),
    listRoles(),
    listPermissionCatalog(),
    listRoleGrants(),
  ]);
  const activeRoles = roles.filter((role) => role.active);
  const canManageRoles = can(actor.permissions, "roles.manage");
  const areas = [...new Set(catalog.map((item) => item.area))];
  const okCopy =
    sp.ok === "creada"
      ? "Cuenta creada."
      : sp.ok === "rol"
        ? "Rol actualizado."
        : sp.ok === "matriz"
          ? "Permisos guardados."
          : sp.ok
            ? "Cuenta actualizada."
            : "";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Personal"
        title="Acceso"
        description="Cada cuenta tiene un rol. La matriz prende o apaga lo que ese rol puede hacer."
      />

      <section className="grid gap-3 sm:grid-cols-3">
        {roles.map((role) => (
          <article key={role.code} className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-medium">{role.name_es}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {role.description || "Rol del lector"} · {role.user_count} {role.user_count === 1 ? "cuenta" : "cuentas"}
              {role.active ? "" : " · inactivo"}
            </p>
          </article>
        ))}
      </section>

      {sp.error && ERRORS[sp.error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[sp.error]}
        </p>
      ) : null}
      {okCopy ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {okCopy}
        </p>
      ) : null}

      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-medium">Nueva cuenta</h2>
        <form action={createUser} className="mt-4 grid gap-4 sm:grid-cols-2">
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
            <select name="role" defaultValue="lector" className={fieldClass} aria-label="Rol">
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
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Cuentas</h2>
        {users.map((user) => (
          <article key={user.id} className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <form action={updateUser} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={user.id} />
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
                <select name="role" defaultValue={user.role} className={fieldClass} aria-label={`Rol de ${user.email}`}>
                  {activeRoles.map((role) => (
                    <option key={role.code} value={role.code}>
                      {role.name_es}
                    </option>
                  ))}
                  {activeRoles.some((role) => role.code === user.role) ? null : <option value={user.role}>{user.role}</option>}
                </select>
              </label>
              <label className="block text-xs font-medium text-muted-foreground">
                Nueva contraseña
                <input name="password" type="password" autoComplete="new-password" placeholder="Sin cambio" className={fieldClass} />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="active" value="1" defaultChecked={user.active} className="size-4 accent-primary" />
                Activa
                {user.id === actor.id ? <span className="text-xs text-muted-foreground">· esta sesión</span> : null}
              </label>
              <div className="flex items-end">
                <button type="submit" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                  Guardar
                </button>
              </div>
            </form>
          </article>
        ))}
      </section>

      {canManageRoles ? (
        <section className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-medium">Nueva rol</h2>
            <form action={createRoleAction} className="mt-4 grid gap-4 sm:grid-cols-2">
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
          </div>

          <div className="overflow-x-auto rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-medium">Matriz</h2>
            <div
              className="mt-4 grid min-w-[40rem] gap-3"
              style={{ gridTemplateColumns: `minmax(10rem, 1.4fr) repeat(${Math.max(roles.length, 1)}, minmax(7rem, 1fr))` }}
            >
              <span />
              {roles.map((role) => (
                <div key={role.code} className="space-y-2">
                  <p className="text-sm font-medium">{role.name_es}</p>
                  <form id={`role-${role.code}`} action={saveRoleAction}>
                    <input type="hidden" name="role" value={role.code} />
                  </form>
                  {role.system ? null : (
                    <div className="flex flex-wrap gap-2">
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
                  )}
                </div>
              ))}
              {areas.map((area) => (
                <div key={area} className="contents">
                  <p className="col-span-full mt-2 text-xs font-medium text-muted-foreground">{area}</p>
                  {catalog
                    .filter((item) => item.area === area)
                    .map((item) => (
                      <div key={item.code} className="contents">
                        <span className="text-sm">{item.name_es}</span>
                        {roles.map((role) => (
                          <label key={`${role.code}-${item.code}`} className="flex min-h-8 items-center">
                            <input
                              form={`role-${role.code}`}
                              type="checkbox"
                              name="permission"
                              value={item.code}
                              defaultChecked={grants[role.code]?.includes(item.code) ?? false}
                              className="size-4 accent-primary"
                              aria-label={`${item.name_es} para ${role.name_es}`}
                            />
                          </label>
                        ))}
                      </div>
                    ))}
                </div>
              ))}
              <span />
              {roles.map((role) => (
                <button
                  key={role.code}
                  type="submit"
                  form={`role-${role.code}`}
                  className="rounded-full border border-border px-3 py-2 text-xs font-medium text-brand"
                >
                  Guardar
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
