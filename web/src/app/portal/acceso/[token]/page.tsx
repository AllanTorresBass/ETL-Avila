import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QrCode, TimerOff } from "lucide-react";
import { getCurrentClient } from "@/lib/client-session";
import { peekQrLoginToken } from "@/lib/client-qr-login";
import { QrSignInButton } from "./qr-sign-in-button";

export const metadata: Metadata = {
  title: "Entrar a mi portal · Ávila GPS",
  robots: { index: false, follow: false },
  // The token is in the path, so it must never leak through a Referer header.
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

export default async function QrAccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (await getCurrentClient()) redirect("/portal");
  const pending = await peekQrLoginToken(token);

  if (!pending) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card px-6 py-10 text-center shadow-sm">
        <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <TimerOff className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-medium tracking-tight text-balance">Este código ya no funciona</h1>
        <p className="text-sm text-muted-foreground text-pretty">
          Los códigos QR duran pocos minutos y se usan una sola vez. Pide uno nuevo en la clínica, o entra con tu cédula.
        </p>
        <Link
          href="/portal/entrar"
          className="btn-green-gradient inline-flex h-12 w-full items-center justify-center rounded-full px-5 text-sm font-medium text-white"
        >
          Entrar con mi cédula
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card px-6 py-10 text-center shadow-sm">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-info">
        <QrCode className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-medium tracking-tight text-balance">
        {pending.firstName ? `Hola, ${pending.firstName}` : "Hola"}
      </h1>
      <p className="text-sm text-muted-foreground text-pretty">
        Toca el botón para entrar a tu portal y ver tus citas, facturas, autorizaciones y documentos.
      </p>
      <QrSignInButton token={token} />
      <p className="text-xs text-muted-foreground">
        ¿No eres tú?{" "}
        <Link href="/portal/entrar" className="underline underline-offset-2">
          Entrar con otra cédula
        </Link>
      </p>
    </section>
  );
}
