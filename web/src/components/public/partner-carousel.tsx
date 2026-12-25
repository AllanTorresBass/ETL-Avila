"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { isInsurerSector } from "@/lib/public-content";
import { visibleRows, type PublicPartner } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "insurers", label: "Aseguradoras" },
  { key: "companies", label: "Empresas" },
] as const;

export function PartnerCarousel() {
  const { site } = useAppointment();
  const partners = visibleRows(site.partners);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [slide, setSlide] = useState(0);

  const filtered = useMemo(() => {
    if (filter === "insurers") return partners.filter((item) => isInsurerSector(item.sector));
    if (filter === "companies") return partners.filter((item) => !isInsurerSector(item.sector));
    return [...partners];
  }, [filter, partners]);

  const slides = useMemo(() => {
    const pages: PublicPartner[][] = [];
    for (let i = 0; i < filtered.length; i += 4) pages.push(filtered.slice(i, i + 4));
    return pages;
  }, [filtered]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-light text-[#0A2A6B] sm:text-3xl">{site.copy.carouselTitle}</h2>
          <p className="mt-1 text-xs font-normal text-slate-600 sm:text-sm">{site.copy.carouselBody}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setFilter(item.key);
                setSlide(0);
              }}
              className={`rounded-full px-3 py-1 text-xs ${
                filter === item.key ? "bg-[#033CA0] text-white" : "bg-white text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {slides.length === 0 ? (
        <p className="rounded-3xl border border-slate-100 bg-white p-6 text-center text-sm text-slate-500">
          No hay convenios en este filtro.
        </p>
      ) : (
        <>
          <div className="flex min-h-[160px] items-center">
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {slides[slide]?.map((item) => (
                <div
                  key={item.name}
                  className="flex flex-col justify-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
                >
                  <h4 className="truncate text-xs font-medium text-[#0A2A6B] sm:text-sm">{item.name}</h4>
                  <p className="mt-0.5 text-xs font-normal text-slate-500">{item.sector}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Anterior"
                onClick={() => setSlide((current) => (current === 0 ? slides.length - 1 : current - 1))}
                className="flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Siguiente"
                onClick={() => setSlide((current) => (current + 1) % slides.length)}
                className="flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Slide ${index + 1}`}
                    onClick={() => setSlide(index)}
                    className={`h-2 rounded-full transition-all ${slide === index ? "w-6 bg-[#6CC24A]" : "w-2 bg-slate-300"}`}
                  />
                ))}
              </div>
              <Link href="/servicios#aseguradoras-empresas" className="text-xs font-medium text-[#033CA0] hover:text-[#6CC24A]">
                Ver convenios
              </Link>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
