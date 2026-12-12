import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Smartphone } from "lucide-react";
import { getCurrentClient } from "@/lib/client-session";
import { publicOrigin } from "@/lib/public-origin";
import { qrDataUrl } from "@/lib/qr";
import { ClientLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Mi portal · Ávila GPS",
};

export const dynamic = "force-dynamic";

export default async function ClientLoginPage() {
  if (await getCurrentClient()) redirect("/portal");
  const url = `${await publicOrigin()}/portal/entrar`;
  const qr = await qrDataUrl(url);

  return (
    <section className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-sm md:grid-cols-[1.1fr_0.9fr]">
      <div className="px-6 py-8 sm:px-10 sm:py-10">
        <ClientLoginForm />
      </div>
      <aside className="hidden flex-col items-center justify-center gap-4 border-l border-border bg-hero px-8 py-10 text-center text-hero-foreground md:flex">
        <Smartphone className="size-6 text-[#9ed4ff]" aria-hidden="true" />
        <p className="text-lg font-medium text-balance">Ábrelo en tu teléfono</p>
        <p className="text-sm text-white/75 text-pretty">Escanea el código con la cámara para entrar desde tu celular.</p>
        {/* A data URL, so next/image adds nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`Código QR que abre ${url}`} width={176} height={176} className="rounded-2xl border border-white/20" />
      </aside>
    </section>
  );
}
