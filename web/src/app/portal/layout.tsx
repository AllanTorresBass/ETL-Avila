import Link from "next/link";
import { House, LogOut } from "lucide-react";
import { getCurrentClient } from "@/lib/client-session";
import { ThemeToggle } from "@/components/theme-toggle";
import { clientSignOut } from "./actions";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await getCurrentClient();

  return (
    <div data-screen="portal" className="mx-auto w-full max-w-4xl px-4 pt-8 pb-12 sm:px-6">
      <header className="mb-6 flex items-center gap-2">
        <Link
          href={client ? "/portal" : "/"}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full text-base font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-primary" />
          <span className="truncate">Ávila GPS</span>
          <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">Mi portal</span>
        </Link>
        <Link
          href="/"
          aria-label="Volver al inicio"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring sm:px-4"
        >
          <House className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Volver al inicio</span>
        </Link>
        <ThemeToggle />
        {client ? (
          <form action={clientSignOut}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Salir
            </button>
          </form>
        ) : null}
      </header>
      {children}
      <p className="mt-10 text-center text-xs text-muted-foreground">
        Tu información es privada. Si usas un equipo compartido, sal de tu cuenta al terminar.
      </p>
    </div>
  );
}
