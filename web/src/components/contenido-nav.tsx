import Link from "next/link";

const SECTIONS = [
  { href: "/contenido", label: "Resumen" },
  { href: "/contenido/contacto", label: "Contacto" },
  { href: "/contenido/inicio", label: "Inicio" },
  { href: "/contenido/nosotros", label: "Nosotros" },
  { href: "/contenido/servicios", label: "Servicios" },
  { href: "/contenido/equipo", label: "Equipo médico" },
  { href: "/contenido/aliados", label: "Aliados" },
  { href: "/contenido/formularios", label: "Formularios" },
  { href: "/contenido/vista-previa", label: "Vista previa" },
] as const;

export function ContenidoNav({ current }: { current: string }) {
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Secciones del sitio público">
      {SECTIONS.map((item) => {
        const active = current === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-full px-3 py-1.5 text-xs ${
              active ? "bg-brand text-white" : "border border-border bg-card text-foreground"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
