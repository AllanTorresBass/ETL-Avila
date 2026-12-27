import Link from "next/link";
import { ArrowRight, CalendarCheck, FileText, FlaskConical, QrCode, Receipt, ShieldCheck } from "lucide-react";

const PORTAL_ITEMS = [
  { label: "Citas", icon: CalendarCheck },
  { label: "Facturas", icon: Receipt },
  { label: "Documentos", icon: FileText },
  { label: "Estudios", icon: FlaskConical },
];

const QR_STEPS = [
  "Abre la cámara de tu teléfono.",
  "Apunta al código de tu tarjeta.",
  "Toca el aviso y luego «Entrar a mi portal».",
];

export function ClientPortalCta() {
  return (
    <section aria-labelledby="portal-clientes" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
      <div className="pub-card pub-reveal grid overflow-hidden lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col items-start gap-6 p-8 sm:p-10">
          <div className="space-y-3">
            <p className="pub-eyebrow">Portal de clientes</p>
            <h2 id="portal-clientes" className="pub-title text-balance text-3xl text-[#0A2A6B] sm:text-4xl">
              Tu historial, a un toque de distancia
            </h2>
            <p className="pub-lead max-w-md text-pretty text-base text-slate-600">
              Entra con tu cédula y consulta tus citas, facturas, documentos y estudios cuando quieras, desde tu teléfono o
              computador.
            </p>
          </div>

          <ul className="flex flex-wrap gap-2" aria-label="Lo que encuentras en tu portal">
            {PORTAL_ITEMS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full bg-[#033CA0]/8 px-3.5 py-2 text-sm font-medium text-[#033CA0]"
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>

          <div className="flex w-full flex-col gap-3 sm:w-auto">
            <Link href="/portal/entrar" className="pub-btn btn-green-gradient h-12 px-8">
              Entrar a mi portal
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <ShieldCheck className="size-4 shrink-0 text-[#0F7A33]" aria-hidden="true" />
              Tu usuario es tu número de cédula.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-5 border-t border-[#0A2A6B]/10 bg-[#F4F8FC] p-8 sm:p-10 lg:border-t-0 lg:border-l">
          <div className="flex items-center gap-4">
            <span className="pub-icon-tile size-14 shrink-0 rounded-2xl">
              <QrCode className="size-7" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-balance text-[#0A2A6B]">¿Te dimos una tarjeta con código QR?</h3>
              <p className="text-sm text-slate-600">Entras sin escribir nada.</p>
            </div>
          </div>
          <ol className="space-y-3">
            {QR_STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm text-slate-700">
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0A2A6B] text-xs font-semibold text-white"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="pt-0.5 text-pretty">{step}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-slate-500 text-pretty">
            El código sirve una sola vez. Si ya no funciona, pídele uno nuevo al personal de Ávila.
          </p>
        </div>
      </div>
    </section>
  );
}
