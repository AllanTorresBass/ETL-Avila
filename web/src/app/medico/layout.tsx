import { LogOut } from "lucide-react";
import { getCurrentMedico } from "@/lib/medico-session";
import { ThemeToggle } from "@/components/theme-toggle";
import { medicoSignOut } from "./actions";

export default async function MedicoPortalLayout({ children }: { children: React.ReactNode }) {
  const medico = await getCurrentMedico();

  return (
    <div data-screen="medico" className="mx-auto w-full max-w-4xl">
      <header className="mb-6 flex items-center gap-2">
        <p className="flex min-h-11 flex-1 items-center gap-2.5 text-base font-semibold tracking-tight text-foreground">
          <span aria-hidden="true" className="size-3 rounded-full bg-primary" />
          Ávila GPS
          <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">Portal de médicos</span>
        </p>
        <ThemeToggle />
        {medico ? (
          <form action={medicoSignOut}>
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
        Solo ves la información relacionada contigo. Si usas un equipo compartido, sal de tu cuenta al terminar.
      </p>
    </div>
  );
}
