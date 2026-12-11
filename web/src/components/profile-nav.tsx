import Link from "next/link";
import { cn } from "@/lib/utils";

export type ProfileView = "resumen" | "seguridad" | "acceso";

const TABS: { id: ProfileView; href: string; label: string }[] = [
  { id: "resumen", href: "/perfil", label: "Resumen" },
  { id: "seguridad", href: "/perfil?vista=seguridad", label: "Seguridad" },
  { id: "acceso", href: "/perfil?vista=acceso", label: "Mi acceso" },
];

export function profileViewFrom(value: string): ProfileView {
  return value === "seguridad" || value === "acceso" ? value : "resumen";
}

export function ProfileTabs({ view }: { view: ProfileView }) {
  return (
    <nav aria-label="Secciones del perfil" className="flex gap-1 overflow-x-auto border-b border-border">
      {TABS.map((tab) => {
        const active = tab.id === view;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-4 text-sm font-medium transition-colors",
              active
                ? "border-brand text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
