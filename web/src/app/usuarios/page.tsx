import type { Metadata } from "next";
import { AccountList, NewAccountForm } from "@/components/acceso-accounts";
import { AccesoMatrix } from "@/components/acceso-matrix";
import { AccesoTabs, RoleFilter, type AccesoView } from "@/components/acceso-nav";
import { NewRoleForm, RoleCards } from "@/components/acceso-roles";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listPermissionCatalog, listRoleGrants, listRoles } from "@/lib/role-data";
import { listStaffUsers } from "@/lib/user-data";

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

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string | string[];
    ok?: string | string[];
    rol?: string | string[];
    vista?: string | string[];
  }>;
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
  const canManageRoles = can(actor.permissions, "roles.manage");
  const view: AccesoView = canManageRoles && first(sp.vista) === "permisos" ? "permisos" : "cuentas";
  const selectedRole = roles.some((role) => role.code === requestedRole) ? requestedRole : "";
  const visibleUsers = selectedRole ? users.filter((user) => user.role === selectedRole) : users;
  const activeSuperAdmins = users.filter((user) => user.role === "super_admin" && user.active).length;
  const defaultNewRole = roles.some((role) => role.active && role.code === selectedRole) ? selectedRole : "lector";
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal"
        title="Acceso"
        description="Quién puede entrar y qué puede hacer."
        help="Cada persona tiene una cuenta con un rol. El rol decide lo que puede ver y hacer. Asigna el rol que necesita para su trabajo y nada más."
      />

      <AccesoTabs
        view={view}
        accountCount={users.length}
        roleCount={roles.length}
        showPermissions={canManageRoles}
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

      {view === "cuentas" ? (
        <div className="space-y-5">
          <NewAccountForm
            roles={roles}
            defaultRole={defaultNewRole}
            open={error === "datos" || error === "password" || error === "duplicate"}
          />
          <section aria-labelledby="cuentas-title" className="space-y-3">
            <h2 id="cuentas-title" className="text-lg font-semibold">
              Cuentas
            </h2>
            <RoleFilter roles={roles} selectedRole={selectedRole} total={users.length} />
            <AccountList
              users={visibleUsers}
              roles={roles}
              actorId={actor.id}
              activeSuperAdmins={activeSuperAdmins}
            />
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          <AccesoMatrix
            roles={roles.map((role) => ({ code: role.code, name_es: role.name_es }))}
            catalog={catalog}
            grants={grants}
            actorRole={actor.role}
            lockOwnRolesManage={canManageRoles}
          />
          <section aria-labelledby="roles-title" className="space-y-3">
            <h2 id="roles-title" className="text-lg font-semibold">
              Administrar roles
            </h2>
            <RoleCards roles={roles} />
            <NewRoleForm open={error === "rol"} />
          </section>
        </div>
      )}
    </div>
  );
}
