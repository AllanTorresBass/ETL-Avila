import { Search, X } from "lucide-react";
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

function accountsHref(role: string, query: string): string {
  const params = new URLSearchParams();
  if (role) params.set("rol", role);
  if (query) params.set("q", query);
  const qs = params.toString();
  return qs ? `/usuarios?${qs}` : "/usuarios";
}

export function AccountSearch({ query, selectedRole }: { query: string; selectedRole: string }) {
  return (
    <form action="/usuarios" role="search" className="flex flex-wrap items-center gap-2">
      {selectedRole ? <input type="hidden" name="rol" value={selectedRole} /> : null}
      <label className="relative min-w-0 flex-1 basis-64">
        <span className="sr-only">Buscar cuentas por nombre o correo</span>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Buscar por nombre o correo"
          autoComplete="off"
          maxLength={100}
          className="block min-h-11 w-full rounded-full border border-border bg-background pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </label>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium hover:bg-secondary"
      >
        Buscar
      </button>
      {query ? (
        <Link
          href={accountsHref(selectedRole, "")}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground hover:text-foreground"
        >
          <X aria-hidden="true" className="size-4" />
          Limpiar
        </Link>
      ) : null}
    </form>
  );
}

export function RoleFilter({
  roles,
  selectedRole,
  total,
  query = "",
}: {
  roles: { code: string; name_es: string; user_count: number }[];
  selectedRole: string;
  total: number;
  query?: string;
}) {
  const chips = [{ code: "", name_es: "Todas", user_count: total }, ...roles];
  return (
    <nav aria-label="Filtrar cuentas por rol" className="flex gap-2 overflow-x-auto pb-1">
      {chips.map((chip) => {
        const active = chip.code === selectedRole;
        return (
          <Link
            key={chip.code || "todas"}
            href={accountsHref(chip.code, query)}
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
