import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentMedico } from "@/lib/medico-session";
import { MedicoChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = {
  title: "Cambiar contraseña · Portal de médicos · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MedicoChangePasswordPage() {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  if (medico.actor) redirect("/medico");

  return (
    <main id="main" className="rounded-3xl border border-border bg-card p-5 sm:p-8">
      <Link
        href="/medico"
        className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full pr-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Mi perfil
      </Link>
      <h1 className="text-2xl font-medium tracking-tight text-balance">Cambiar contraseña</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Tu usuario sigue siendo <strong className="text-foreground">{medico.login}</strong>. Solo cambia la contraseña con la
        que entras.
      </p>
      <MedicoChangePasswordForm />
    </main>
  );
}
