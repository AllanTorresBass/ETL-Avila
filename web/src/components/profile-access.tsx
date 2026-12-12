import { Check, Minus } from "lucide-react";
import { ACCESS_ROLE_HINTS } from "@/lib/access";
import type { PermissionRow } from "@/lib/role-data";
import type { SessionUser } from "@/lib/session-db";
import { cardClass } from "@/components/profile-ui";
import { cn } from "@/lib/utils";

export function AccessSummary({
  user,
  catalog,
  description,
}: {
  user: SessionUser;
  catalog: PermissionRow[];
  description: string | null;
}) {
  const granted = new Set<string>(user.permissions);
  const total = catalog.length;
  const count = catalog.filter((permission) => granted.has(permission.code)).length;
  const hint = description || (ACCESS_ROLE_HINTS as Record<string, string | undefined>)[user.role];
  const areas = new Map<string, PermissionRow[]>();
  for (const permission of catalog) {
    areas.set(permission.area, [...(areas.get(permission.area) ?? []), permission]);
  }

  return (
    <div className="space-y-5">
      <section aria-labelledby="acceso-rol" className={cardClass}>
        <p className="text-sm font-medium text-brand">Tu rol</p>
        <h2 id="acceso-rol" className="text-xl font-semibold">
          {user.roleName}
        </h2>
        {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
        <div className="mt-4">
          <p className="text-sm">
            Puedes hacer <span className="font-semibold">{count}</span> de {total} acciones.
          </p>
          <div
            role="progressbar"
            aria-label="Acciones permitidas"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={count}
            className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          ¿Necesitas algo más? Pídele a un super admin que ajuste tu rol.
        </p>
      </section>

      <section aria-labelledby="acceso-permisos" className={cardClass}>
        <h2 id="acceso-permisos" className="text-lg font-semibold">
          Qué puedes hacer
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {[...areas.entries()].map(([area, permissions]) => (
            <div key={area}>
              <h3 className="text-sm font-semibold text-muted-foreground">{area}</h3>
              <ul className="mt-2 space-y-1.5">
                {permissions.map((permission) => {
                  const allowed = granted.has(permission.code);
                  return (
                    <li key={permission.code} className="flex items-center gap-2.5 text-sm">
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full",
                          allowed ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {allowed ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <Minus className="size-3" aria-hidden="true" />
                        )}
                      </span>
                      <span className={allowed ? "text-foreground" : "text-muted-foreground"}>
                        {permission.name_es}
                        <span className="sr-only">{allowed ? " (permitido)" : " (no permitido)"}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
