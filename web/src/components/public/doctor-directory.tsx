"use client";

import { CalendarCheck, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { unsplashPhoto } from "@/lib/public-content";
import { directoryHelperText, visibleRows } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";

export function DoctorDirectory({ initialCategory }: { initialCategory?: string }) {
  const { openModal, site } = useAppointment();
  const categories = site.doctorCategories;
  const start = initialCategory && categories.includes(initialCategory) ? initialCategory : "Todas";
  const [category, setCategory] = useState(start);
  const [query, setQuery] = useState("");
  const doctors = useMemo(() => visibleRows(site.doctors), [site.doctors]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const categoryOk = category === "Todas" || doctor.category === category;
      const textOk = doctor.name.toLowerCase().includes(needle) || doctor.specialty.toLowerCase().includes(needle);
      return categoryOk && textOk;
    });
  }, [category, doctors, query]);

  function reset() {
    setQuery("");
    setCategory("Todas");
  }

  return (
    <section aria-label="Directorio médico" className="mx-auto max-w-6xl space-y-8 px-4 pt-16 pb-24 sm:px-6">
      <p className="mx-auto max-w-2xl text-center text-sm text-slate-600">{directoryHelperText(site)}</p>

      <div className="pub-card sticky top-24 z-20 space-y-4 bg-white/90 p-4 backdrop-blur-xl sm:p-5">
        <div role="search" className="relative">
          <label htmlFor="buscar-medico" className="sr-only">
            Buscar médico por nombre o especialidad
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="buscar-medico"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre o especialidad médica..."
            autoComplete="off"
            className="pub-field rounded-full pr-12 pl-12 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Borrar búsqueda"
              className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div role="group" aria-label="Filtrar por categoría" className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
          {categories.map((chip) => (
            <button key={chip} type="button" aria-pressed={category === chip} onClick={() => setCategory(chip)} className="pub-chip">
              {chip}
            </button>
          ))}
        </div>
      </div>

      <p role="status" aria-live="polite" className="text-sm text-slate-500">
        {filtered.length === 1 ? "1 especialista encontrado" : `${filtered.length} especialistas encontrados`}
      </p>

      {filtered.length === 0 ? (
        <div className="pub-card p-12 text-center">
          <h3 className="text-xl font-semibold text-[#0A2A6B]">No se encontraron médicos</h3>
          <p className="mt-2 text-sm text-slate-500">Intenta cambiar los términos de búsqueda o el filtro de especialidad.</p>
          <button type="button" onClick={reset} className="pub-btn pub-btn-outline mt-6">
            Limpiar filtros
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((doctor) => (
            <li key={doctor.id}>
              <article className="pub-card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-xl">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#033CA0]/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={unsplashPhoto(doctor.photoId, 400)}
                    alt={`Retrato de ${doctor.name}`}
                    width={400}
                    height={300}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-[#033CA0] shadow-sm">
                    {doctor.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="space-y-1">
                    <h3 className="text-base leading-snug font-semibold text-[#0A2A6B]">{doctor.name}</h3>
                    <p className="text-sm font-medium text-[#0F7A33]">{doctor.specialty}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal({ specialist: doctor.name })}
                    aria-label={`Agendar cita con ${doctor.name}`}
                    className="pub-btn pub-btn-outline mt-auto w-full"
                  >
                    <CalendarCheck className="size-4" aria-hidden="true" />
                    Agendar Cita
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
