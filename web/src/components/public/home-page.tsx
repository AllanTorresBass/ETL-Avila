"use client";

import Link from "next/link";
import { HOME_OFFERS, HOME_UNITS, HERO_CHIPS, PROOF_FACTS } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";
import { PartnerCarousel } from "@/components/public/partner-carousel";

export function HomePage() {
  const { openModal } = useAppointment();

  return (
    <div>
      <section className="relative flex min-h-[92vh] w-full items-center justify-center overflow-hidden bg-[#0A2A6B] pt-28 pb-20 sm:pt-36 lg:min-h-screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-bg-base.png" alt="Fondo médico azul Ávila GPS" className="absolute inset-0 h-full w-full object-cover object-center brightness-105" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#033CA0]/90 via-[#0A2A6B]/80 to-[#0A2A6B]/40" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/doctor-transparent.png"
          alt="Médico Ávila GPS"
          className="pointer-events-none absolute right-0 bottom-0 z-10 hidden h-[78%] w-auto object-contain sm:right-6 lg:right-16 lg:block"
        />
        <div className="relative z-20 mx-auto flex w-full max-w-6xl flex-col justify-center px-4 sm:px-6">
          <h1 className="max-w-3xl text-4xl font-light text-white sm:text-6xl lg:text-7xl">
            Atención médica integral, <span className="text-[#6CC24A]">cuando la necesitas.</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm font-light text-white/85 sm:text-base">
            En Ávila Gestión Profesional de Salud te ofrecemos servicios médicos de calidad, con un enfoque humano,
            profesional y cercano.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-6">
            <button type="button" onClick={() => openModal()} className="btn-green-gradient rounded-full px-8 py-3.5 text-xs tracking-wide sm:text-sm">
              Solicitar atención
            </button>
            <Link href="/nosotros" className="rounded-full border border-white/40 bg-white/10 px-8 py-3.5 text-xs text-white backdrop-blur sm:text-sm">
              Conoce más
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {HERO_CHIPS.map((chip) => (
              <span key={chip} className="rounded-2xl border border-white/25 bg-white/10 px-3 py-2 text-xs text-white backdrop-blur">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-light text-[#0A2A6B] sm:text-4xl">Unidades Médicas Especializadas</h2>
            <p className="mt-2 text-sm text-slate-600">Diagnóstico de alta precisión y respaldo clínico para tu salud integral y empresarial.</p>
          </div>
          <Link href="/servicios" className="text-xs font-medium text-[#033CA0]">
            Explorar unidades
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOME_UNITS.map((unit) => (
            <button
              key={unit.id}
              type="button"
              onClick={() => openModal({ service: unit.modalServiceId })}
              className="rounded-3xl border border-white bg-white/90 p-7 text-left shadow-sm backdrop-blur-md"
            >
              <h3 className="text-sm font-medium text-[#0A2A6B]">{unit.title}</h3>
              <p className="mt-2 text-xs font-light text-slate-600">{unit.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-light text-[#0A2A6B] sm:text-4xl">¿Qué ofrecemos?</h2>
            <p className="mt-2 text-sm text-slate-600">Una amplia gama de servicios médicos para ti y tu familia.</p>
          </div>
          <Link href="/servicios" className="text-xs font-medium text-[#033CA0]">
            Ver todos los servicios
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_OFFERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openModal({ service: item.id === "medical-specialties" ? "specialist-consultations" : item.id })}
              className="rounded-3xl border border-slate-100 bg-white p-5 text-left shadow-sm"
            >
              <h3 className="text-sm font-medium text-[#0A2A6B]">{item.title}</h3>
              <p className="mt-2 text-xs font-light text-slate-600">{item.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&q=80&w=1600"
          alt="Estetoscopio Ávila GPS"
          className="absolute inset-0 h-full w-full object-cover brightness-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#033CA0]/95 via-[#0A2A6B]/85 to-[#033CA0]/70" />
        <div className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
          <h2 className="text-3xl font-light text-white sm:text-4xl">
            ¿Por qué elegirnos? <span className="font-normal text-sky-200">Tu bienestar es nuestra prioridad</span>
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PROOF_FACTS.map((fact) => (
              <div key={fact.title} className="rounded-2xl border border-white/30 bg-white/15 p-3.5 backdrop-blur-md">
                <h4 className="text-xs font-semibold text-white sm:text-sm">{fact.title}</h4>
                <p className="text-xs font-normal text-sky-100">{fact.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-light text-[#0A2A6B] sm:text-4xl">Tu médico siempre contigo</h2>
        <p className="mt-2 text-sm text-slate-600">Consulta desde donde estés, cuando lo necesites.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {["Llamadas", "Chat online", "24/7"].map((chip) => (
            <span key={chip} className="rounded-full bg-white px-4 py-2 text-xs text-[#033CA0] shadow-sm">
              {chip}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-8 text-white sm:p-12">
          <h2 className="text-2xl font-light sm:text-3xl">Tu tranquilidad y la de tu familia es nuestra misión principal</h2>
          <p className="mt-3 max-w-2xl text-sm font-light text-sky-100">
            Asistencia médica, telemedicina, laboratorio e imágenes a tu alcance en tu hogar o en nuestras instalaciones.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <PartnerCarousel />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <h2 className="text-2xl font-light text-[#0A2A6B]">Estamos aquí para ti</h2>
          <p className="mt-2 text-sm text-slate-600">Contáctanos y recibe la atención que mereces. Tu salud no puede esperar.</p>
          <button type="button" onClick={() => openModal()} className="btn-green-gradient mt-6 rounded-full px-5 py-2.5 text-xs">
            Solicitar atención
          </button>
        </div>
        <p className="mt-10 text-center text-sm font-light text-slate-500">
          Revolucionando la atención médica con un enfoque humano, digno y cercano.
        </p>
      </section>
    </div>
  );
}
