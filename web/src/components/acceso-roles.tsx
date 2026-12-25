import Link from "next/link";
import { ChevronDown, ShieldPlus } from "lucide-react";
import type { RoleRow } from "@/lib/role-data";
import { cn } from "@/lib/utils";
import { createRoleAction, deleteRoleAction, setRoleActiveAction } from "@/app/(reader)/usuarios/actions";
import { fieldClass, summaryClass } from "@/components/acceso-accounts";

function accountCount(count: number): string {
  if (count === 0) return "Sin cuentas";
  return count === 1 ? "1 cuenta" : `${count} cuentas`;
}

export function RoleCards({ roles }: { roles: RoleRow[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {roles.map((role) => (
        <li
          key={role.code}
          className={cn(
            "flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm",
            !role.active && "opacity-75",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{role.name_es}</h3>
            {role.system ? (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Del sistema
              </span>
            ) : null}
            {role.active ? null : (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Inactivo
              </span>
            )}
          </div>
          <p className="mt-1.5 flex-1 text-sm text-pretty text-muted-foreground">
            {role.description || "Rol personalizado"}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            {role.user_count > 0 ? (
              <Link href={`/usuarios?rol=${role.code}`} className="text-sm font-medium text-brand hover:underline">
                {accountCount(role.user_count)}
              </Link>
            ) : (
              <span className="text-sm text-muted-foreground">{accountCount(role.user_count)}</span>
            )}
            {role.system ? null : (
              <div className="flex items-center gap-1">
                <form action={setRoleActiveAction}>
                  <input type="hidden" name="role" value={role.code} />
                  <input type="hidden" name="active" value={role.active ? "0" : "1"} />
                  <button type="submit" className="min-h-9 rounded-full px-3 text-xs font-medium text-brand hover:bg-secondary">
                    {role.active ? "Desactivar" : "Activar"}
                  </button>
                </form>
                {role.user_count === 0 ? (
                  <form action={deleteRoleAction}>
                    <input type="hidden" name="role" value={role.code} />
                    <button type="submit" className="min-h-9 rounded-full px-3 text-xs font-medium text-danger hover:bg-danger-soft">
                      Borrar
                    </button>
                  </form>
                ) : null}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function NewRoleForm({ open }: { open: boolean }) {
  return (
    <details className="group rounded-3xl border border-border bg-card shadow-sm" {...(open ? { open: true } : {})}>
      <summary className={summaryClass}>
        <span className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand/15 text-brand">
            <ShieldPlus aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-base font-semibold">Nuevo rol</span>
            <span className="block text-sm text-muted-foreground">Crea un nivel de permiso a medida</span>
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <form action={createRoleAction} className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Nombre del rol
          <input name="name" required className={fieldClass} />
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm sm:mt-7">
          <input type="checkbox" name="copy" value="lector" className="size-5 accent-primary" />
          Empezar con los permisos de Lector
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium text-white hover:opacity-90"
          >
            Crear rol
          </button>
        </div>
      </form>
    </details>
  );
}
