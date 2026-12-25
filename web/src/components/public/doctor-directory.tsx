"use client";

import { useMemo, useState } from "react";
import { DOCTORS, DOCTOR_CATEGORIES, isDoctorCategory, unsplashPhoto, type DoctorCategory } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";

export function DoctorDirectory({ initialCategory }: { initialCategory?: string }) {
  const { openModal } = useAppointment();
  const start: DoctorCategory = initialCategory && isDoctorCategory(initialCategory) ? initialCategory : "Todas";
  const [category, setCategory] = useState<DoctorCategory>(start);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.toLowerCase();
    return DOCTORS.filter((doctor) => {
      const categoryOk = category === "Todas" || doctor.category === category;
      const textOk =
        doctor.name.toLowerCase().includes(needle) || doctor.specialty.toLowerCase().includes(needle);
      return categoryOk && textOk;
    });
  }, [category, query]);

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 pb-20 sm:px-6">
      <p className="text-center text-xs text-slate-500">
        El directorio lista {DOCTORS.length} especialistas. La cifra publicada en Nosotros es 45+.
      </p>
      <div className="space-y-5 rounded-3xl border border-white bg-white/80 p-6 shadow-xl backdrop-blur-md">
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por nombre o especialidad médica..."
          className="w-full rounded-full border border-slate-200 bg-white py-3 pr-4 pl-4 text-xs text-[#0A2A6B] outline-none placeholder:text-slate-400 focus:border-transparent focus:ring-2 focus:ring-[#6CC24A]"
        />
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:justify-center">
          {DOCTOR_CATEGORIES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setCategory(chip)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs ${
                category === chip ? "bg-[#033CA0] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white bg-white/80 p-10 text-center shadow-xl">
          <h3 className="mb-1 text-lg font-light text-[#0A2A6B]">No se encontraron médicos</h3>
          <p className="text-xs font-light text-slate-500">
            Intenta cambiar los términos de búsqueda o el filtro de especialidad.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((doctor) => (
            <article key={doctor.id} className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
              <div>
                <div className="relative h-56 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={unsplashPhoto(doctor.photoId, 400)}
                    alt={doctor.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] text-[#033CA0] shadow-sm">
                    {doctor.category}
                  </span>
                </div>
                <div className="space-y-2 p-5">
                  <h3 className="text-sm leading-snug font-normal text-[#0A2A6B] group-hover:text-[#033CA0]">{doctor.name}</h3>
                  <p className="text-xs font-light text-[#6CC24A]">{doctor.specialty}</p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => openModal({ specialist: doctor.name })}
                  className="flex w-full items-center justify-center rounded-full border border-[#033CA0]/30 px-4 py-2 text-xs text-[#033CA0] hover:bg-[#033CA0] hover:text-white"
                >
                  Agendar Cita
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
