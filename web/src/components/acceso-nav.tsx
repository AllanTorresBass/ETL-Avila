import Link from "next/link";
import { cn } from "@/lib/utils";

export type AccesoView = "cuentas" | "permisos";

export function AccesoTabs({
  view,
  accountCount,
  roleCount,
  showPermissions,
}: {
  view: AccesoView;
  accountCount: number;
  roleCount: number;
  showPermissions: boolean;
}) {
  const tabs: { id: AccesoView; href: string; label: string; count: number }[] = [
    { id: "cuentas", href: "/usuarios", label: "Cuentas", count: accountCount },
  ];
  if (showPermissions) {
    tabs.push({ id: "permisos", href: "/usuarios?vista=permisos", label: "Roles y permisos", count: roleCount });
  }
  return (
    <nav aria-label="Secciones de acceso" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((tab) => {
        const active = tab.id === view;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors",
              active
                ? "border-brand text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs",
                active ? "bg-brand/15 text-brand" : "bg-muted text-muted-foreground",
              )}
            >
              {tab.count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function RoleFilter({
  roles,
  selectedRole,
  total,
}: {
  roles: { code: string; name_es: string; user_count: number }[];
  selectedRole: string;
  total: number;
}) {
  const chips = [{ code: "", name_es: "Todas", user_count: total }, ...roles];
  return (
    <nav aria-label="Filtrar cuentas por rol" className="flex gap-2 overflow-x-auto pb-1">
      {chips.map((chip) => {
        const active = chip.code === selectedRole;
        return (
          <Link
            key={chip.code || "todas"}
            href={chip.code ? `/usuarios?rol=${chip.code}` : "/usuarios"}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
              active ? "bg-brand/15 text-brand" : "border border-border text-foreground hover:bg-secondary",
            )}
          >
            {chip.name_es}
            <span className="text-xs text-muted-foreground">{chip.user_count}</span>
          </Link>
        );
      })}
    </nav>
  );
}
