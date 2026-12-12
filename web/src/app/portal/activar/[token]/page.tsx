import type { Metadata } from "next";
import Link from "next/link";
import { findOpenInvite } from "@/lib/client-data";
import { ActivateForm } from "./activate-form";

export const metadata: Metadata = {
  title: "Crear contraseña · Mi portal · Ávila GPS",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

export default async function ActivatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findOpenInvite(token);

  return (
    <section className="mx-auto max-w-md rounded-3xl border border-border bg-card px-6 py-8 shadow-sm sm:px-10 sm:py-10">
      {invite ? (
        <ActivateForm token={token} login={invite.login} />
      ) : (
        <div>
          <p className="text-xs font-medium tracking-wider text-warning uppercase">Enlace no válido</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-balance">Este enlace ya no sirve</h1>
          <p className="mt-2 text-sm text-muted-foreground text-pretty">
            Los enlaces duran 48 horas y se usan una sola vez. Pide uno nuevo en la clínica.
          </p>
          <Link
            href="/portal/entrar"
            className="mt-6 inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium text-brand"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      )}
    </section>
  );
}
