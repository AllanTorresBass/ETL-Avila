import Link from "next/link";
import { House, LogOut, Undo2 } from "lucide-react";
import { getCurrentMedico } from "@/lib/medico-session";
import { ThemeToggle } from "@/components/theme-toggle";
import { medicoSignOut } from "./actions";
import { stopMedicoImpersonation } from "./impersonation-actions";

export default async function MedicoPortalLayout({ children }: { children: React.ReactNode }) {
  const medico = await getCurrentMedico();
  const name = medico
    ? `${medico.title === "dra" ? "Dra." : "Dr."} ${medico.fullName}`
    : null;

  return (
    <div data-screen="medico" className="mx-auto w-full max-w-4xl px-4 pt-8 pb-12 sm:px-6">
      {medico?.actor ? (
        <div className="mb-6 rounded-2xl border border-border bg-warning-soft px-4 py-3 text-warning sm:px-5">
          <form action={stopMedicoImpersonation} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p role="status" className="text-sm text-pretty">
                Estás viendo el portal de <strong className="font-semibold">{name}</strong> como personal.
              </p>
              <p className="mt-1 text-sm text-pretty">
                Abre una consulta confirmada para pedir estudios. La contraseña del médico sigue bloqueada.
              </p>
            </div>
            <button
              type="submit"
              className="btn-green-gradient inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white"
            >
              <Undo2 className="size-4" aria-hidden="true" />
              Volver a personal
            </button>
          </form>
        </div>
      ) : null}
      <header className="mb-6 flex items-center gap-2">
        <Link
          href={medico ? "/medico" : "/"}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full text-base font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-primary" />
          <span className="truncate">Ávila GPS</span>
          <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">Portal de médicos</span>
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
        {medico ? (
          <form action={medico?.actor ? stopMedicoImpersonation : medicoSignOut}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="size-4" aria-hidden="true" />
              {medico.actor ? "Volver" : "Salir"}
            </button>
          </form>
        ) : null}
      </header>
      {children}
      <p className="mt-10 text-center text-xs text-muted-foreground">
        {medico?.actor
          ? "Vista de personal: puedes pedir estudios desde una consulta confirmada. No cambies la contraseña del médico desde aquí."
          : "Solo ves la información relacionada contigo. Si usas un equipo compartido, sal de tu cuenta al terminar."}
      </p>
    </div>
  );
}
