"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { isInsurerSector } from "@/lib/public-content";
import { visibleRows, type PublicPartner } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";
import { SectionHeading } from "@/components/public/section-heading";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "insurers", label: "Aseguradoras" },
  { key: "companies", label: "Empresas" },
] as const;

const PAGE_SIZE = 4;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function partnerInitials(name: string) {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export function PartnerCarousel() {
  const { site } = useAppointment();
  const partners = useMemo(() => visibleRows(site.partners), [site.partners]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);

  const filtered = useMemo(() => {
    if (filter === "insurers") return partners.filter((item) => isInsurerSector(item.sector));
    if (filter === "companies") return partners.filter((item) => !isInsurerSector(item.sector));
    return partners;
  }, [filter, partners]);

  const slides = useMemo(() => {
    const pages: PublicPartner[][] = [];
    for (let i = 0; i < filtered.length; i += PAGE_SIZE) pages.push(filtered.slice(i, i + PAGE_SIZE));
    return pages;
  }, [filtered]);

  const autoplay = !paused && !reducedMotion && slides.length > 1;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 4500);
    return () => window.clearInterval(timer);
  }, [autoplay, slides.length]);

  return (
    <section
      aria-roledescription="carrusel"
      aria-labelledby="convenios"
      className="space-y-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading id="convenios" eyebrow="Convenios" title={site.copy.carouselTitle} body={site.copy.carouselBody} />
        <div role="group" aria-label="Filtrar convenios" className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
              onClick={() => {
                setFilter(item.key);
                setSlide(0);
              }}
              className="pub-chip"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {slides.length === 0 ? (
        <p className="pub-card p-6 text-center text-sm text-slate-500">No hay convenios en este filtro.</p>
      ) : (
        <>
          <ul
            key={`${filter}-${slide}`}
            aria-live={autoplay ? "off" : "polite"}
            className="pub-enter grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {slides[slide]?.map((item) => (
              <li key={item.name} className="pub-card flex items-center gap-4 p-5">
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#033CA0]/8 text-sm font-semibold text-[#033CA0]"
                  aria-hidden="true"
                >
                  {partnerInitials(item.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0A2A6B]">{item.name}</p>
                  <p className="truncate text-xs text-slate-500">{item.sector}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Convenios anteriores"
                onClick={() => setSlide((current) => (current === 0 ? slides.length - 1 : current - 1))}
                className="flex size-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A2A6B] hover:border-[#033CA0]"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Convenios siguientes"
                onClick={() => setSlide((current) => (current + 1) % slides.length)}
                className="flex size-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A2A6B] hover:border-[#033CA0]"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
              {slides.length > 1 && !reducedMotion ? (
                <button
                  type="button"
                  aria-label={paused ? "Reanudar rotación automática" : "Pausar rotación automática"}
                  onClick={() => setPaused((value) => !value)}
                  className="flex size-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A2A6B] hover:border-[#033CA0]"
                >
                  {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                </button>
              ) : null}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex" role="group" aria-label="Seleccionar página">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Página ${index + 1} de ${slides.length}`}
                    aria-current={slide === index}
                    onClick={() => setSlide(index)}
                    className="flex h-11 w-5 items-center justify-center"
                  >
                    <span
                      className={`h-2 rounded-full transition-all ${slide === index ? "w-6 bg-[#6CC24A]" : "w-2 bg-slate-300"}`}
                    />
                  </button>
                ))}
              </div>
              <Link href="/servicios#aseguradoras-empresas" className="text-sm font-medium text-[#033CA0] hover:text-[#0F7A33]">
                Ver convenios
              </Link>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
