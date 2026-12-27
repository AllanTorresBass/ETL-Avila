import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EcgLine } from "@/components/public/ecg-line";

export function PageBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="pub-dark relative overflow-hidden bg-gradient-to-br from-[#033CA0] via-[#0A2A6B] to-[#0A1F4D] pt-32 pb-20 text-white sm:pt-44 sm:pb-24">
      <div className="pub-dots absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-32 -right-24 size-[28rem] rounded-full bg-[#5BB2F5]/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 size-[26rem] rounded-full bg-[#6CC24A]/20 blur-3xl" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <nav aria-label="Ruta de navegación" className="pub-enter mb-6">
          <ol className="flex items-center gap-1.5 text-xs text-sky-200">
            <li>
              <Link href="/" className="rounded-full px-1 py-1 hover:text-white">
                Inicio
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="font-medium text-white">
              {title}
            </li>
          </ol>
        </nav>
        <h1 className="pub-title pub-enter max-w-3xl text-4xl sm:text-6xl" style={{ animationDelay: "80ms" }}>
          {title}
        </h1>
        <p className="pub-lead pub-enter mt-5 max-w-2xl text-base text-sky-100 sm:text-lg" style={{ animationDelay: "160ms" }}>
          {subtitle}
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 translate-y-1/2 opacity-70">
        <EcgLine />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" aria-hidden="true" />
    </div>
  );
}
