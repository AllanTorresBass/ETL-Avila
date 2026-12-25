import Link from "next/link";
import { signOut } from "@/app/(reader)/sign-in/actions";

export default function ForbiddenPage() {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
      <p className="text-lg font-medium text-foreground">No tienes permiso para ver esta sección</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Tu cuenta no incluye esta pantalla. Si la necesitas, pide a un administrador que cambie tu permiso en
        &ldquo;Cuentas del equipo&rdquo;.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/inicio"
          className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium text-white"
        >
          Volver al inicio
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full border border-border px-6 text-sm font-medium text-brand"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
