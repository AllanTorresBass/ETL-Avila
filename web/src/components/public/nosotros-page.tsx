"use client";

import { ALLIED_CLINICS, NOSOTROS_PILLARS, PUBLISHED_STATS } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";
import { PageBanner } from "@/components/public/page-banner";

export function NosotrosPage() {
  const { openModal } = useAppointment();

  return (
    <div className="space-y-16 pb-20">
      <PageBanner
        title="Gestión Profesional de Salud Ávila C.A."
        subtitle="Atención médica integral con trato cercano, transparente y humano para cuidar de ti, tu familia y tu empresa."
      />
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-3xl border border-white/90 bg-white/85 p-8 shadow-xl backdrop-blur-md sm:p-10 lg:col-span-7">
            <div className="space-y-5">
              <h2 className="text-3xl font-light text-[#0A2A6B] sm:text-4xl">
                Excelencia médica pensada en <span className="font-normal text-[#6CC24A]">tu tranquilidad y la de tu familia</span>
              </h2>
              <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                En <strong className="font-semibold text-[#0A2A6B]">Gestión Profesional de Salud Ávila C.A.</strong> creemos
                que cuidar tu salud no debería ser frío ni complicado. Nacimos para estar cerca cuando más lo necesitas,
                acompañando a cada paciente y su familia con calidez, respeto y respuestas médicas oportunas, ya sea en tu
                hogar o en nuestras instalaciones.
              </p>
              <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                Reunimos asistencia médica primaria, especialistas, unidades de cardiología, radiología e imágenes,
                laboratorio clínico, enfermería y medicina ocupacional bajo una atención honesta y humana, enfocada en
                escuchar, diagnosticar a tiempo y devolverte la tranquilidad.
              </p>
              <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
                {NOSOTROS_PILLARS.map((pillar) => (
                  <p key={pillar} className="text-xs font-normal text-[#0A2A6B] sm:text-sm">
                    {pillar}
                  </p>
                ))}
              </div>
            </div>
          </div>
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl p-8 text-white shadow-xl sm:p-10 lg:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=800"
              alt="Ávila GPS Clínica"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-[#0A2A6B]/55" />
            <div className="relative z-10 mt-auto">
              <p className="text-lg font-medium">Compromiso Humano</p>
              <p className="text-sm text-sky-100">Valera, Estado Trujillo</p>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-8 text-white shadow-2xl sm:p-12">
          <div className="relative z-10 grid grid-cols-2 gap-8 text-center lg:grid-cols-4">
            {PUBLISHED_STATS.map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-light">{stat.value}</p>
                <p className="mt-1 text-sm">{stat.label}</p>
                <p className="mt-1 text-xs text-sky-100">{stat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-3xl font-light text-[#0A2A6B] sm:text-4xl">Instituciones aliadas</h2>
          <p className="mx-auto mt-2 max-w-xl text-xs font-normal text-slate-600 sm:text-sm">
            Trabajamos en alianza con centros médicos, clínicas y laboratorios de confianza para brindarte una atención
            completa.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ALLIED_CLINICS.map((clinic) => (
            <article key={clinic.name} className="rounded-2xl border border-white bg-white/80 p-5 shadow-md backdrop-blur-md">
              <h3 className="text-sm font-medium text-[#0A2A6B]">{clinic.name}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {clinic.city} · {clinic.tag}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <h3 className="text-2xl font-light text-[#0A2A6B]">¿Deseas afiliar tu empresa o requerir atención?</h3>
          <p className="mt-2 text-xs font-light text-slate-600">Nuestro equipo de coordinadores médicos responderá todas tus dudas al instante.</p>
          <button type="button" onClick={() => openModal()} className="btn-green-gradient mt-6 rounded-full px-5 py-2.5 text-xs">
            Solicitar Atención Ahora
          </button>
        </div>
      </section>
    </div>
  );
}
