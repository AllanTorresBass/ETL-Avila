"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, HeartPulse, MapPin, MessageCircle, Phone, Video } from "lucide-react";
import { useAppointment } from "@/components/public/appointment-provider";
import { ClientPortalCta } from "@/components/public/client-portal-cta";
import { EcgLine } from "@/components/public/ecg-line";
import { PartnerCarousel } from "@/components/public/partner-carousel";
import { SectionHeading } from "@/components/public/section-heading";
import { iconForService } from "@/components/public/service-icons";
import { visibleRows } from "@/lib/public-site";
import { whatsAppHref } from "@/lib/public-whatsapp";

const TELE_CHANNELS = ["Llamadas", "Chat online", "24/7"];

export function HomePage() {
  const { openModal, site } = useAppointment();
  const copy = site.copy;
  const contact = site.contact;
  const units = visibleRows(site.homeUnits);
  const offers = visibleRows(site.homeOffers);
  const proofFacts = visibleRows(site.proofFacts);

  return (
    <div>
      <section className="pub-dark relative isolate flex min-h-[100svh] w-full items-center overflow-hidden bg-[#0A2A6B] pt-28 pb-32 sm:pt-36">
        <Image
          src="/hero-bg-base.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#033CA0]/95 via-[#0A2A6B]/85 to-[#0A2A6B]/40" aria-hidden="true" />
        <div className="pub-dots absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
        <Image
          src="/doctor-transparent.png"
          alt="Médico de Ávila GPS sonriendo"
          width={533}
          height={800}
          priority
          sizes="(min-width: 1024px) 40vw, 0px"
          className="pointer-events-none absolute right-0 bottom-0 z-10 hidden h-[80%] w-auto object-contain lg:right-16 lg:block"
        />
        <div className="relative z-20 mx-auto flex w-full max-w-6xl flex-col px-4 sm:px-6">
          <p className="pub-eyebrow pub-enter mb-6">Atención médica integral · Valera</p>
          <h1 className="pub-title pub-enter max-w-3xl text-5xl text-white sm:text-6xl lg:text-7xl" style={{ animationDelay: "80ms" }}>
            {copy.homeHeroLead}
            <strong className="text-[#6CC24A]">{copy.homeHeroAccent}</strong>
          </h1>
          <p className="pub-lead pub-enter mt-6 max-w-xl text-base text-white/85 sm:text-lg" style={{ animationDelay: "160ms" }}>
            {copy.homeHeroBody}
          </p>
          <div className="pub-enter mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
            <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient h-12 px-8">
              {copy.homeHeroPrimary}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <Link href="/nosotros" className="pub-btn pub-btn-glass h-12 px-8">
              {copy.homeHeroSecondary}
            </Link>
          </div>
          <ul className="pub-enter mt-10 flex max-w-2xl flex-wrap gap-2" style={{ animationDelay: "320ms" }} aria-label="Servicios destacados">
            {site.heroChips.map((chip) => (
              <li key={chip} className="pub-glass-dark rounded-full px-4 py-2 text-sm text-white">
                {chip}
              </li>
            ))}
          </ul>
        </div>
        <div className="pub-glass-dark pub-float absolute right-6 bottom-36 z-20 hidden items-center gap-3 rounded-2xl p-4 text-white xl:flex">
          <span className="relative flex size-10 items-center justify-center rounded-full bg-[#6CC24A]">
            <HeartPulse className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">Telemedicina 24/7</p>
            <p className="text-xs text-sky-100">Atención inmediata por llamada o chat</p>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 opacity-60">
          <EcgLine />
        </div>
      </section>

      <section aria-label="Datos de contacto" className="relative z-30 mx-auto -mt-14 max-w-6xl px-4 sm:px-6">
        <ul className="pub-card grid grid-cols-1 divide-y divide-[#0A2A6B]/10 overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
          <li>
            <a href={`tel:${contact.phone1}`} className="flex items-center gap-4 p-5 transition-colors hover:bg-[#033CA0]/5">
              <span className="pub-icon-tile">
                <Phone className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs text-slate-500">Llámanos</span>
                <span className="block text-sm font-semibold">{contact.phone1}</span>
              </span>
            </a>
          </li>
          <li className="flex items-center gap-4 p-5">
            <span className="pub-icon-tile">
              <Clock className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs text-slate-500">Horario</span>
              <span className="block text-sm font-semibold">{contact.hours}</span>
            </span>
          </li>
          <li className="flex items-center gap-4 p-5">
            <span className="pub-icon-tile">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs text-slate-500">Visítanos</span>
              <span className="block text-sm font-semibold">{contact.address}</span>
            </span>
          </li>
        </ul>
      </section>

      <ClientPortalCta />

      <section aria-labelledby="unidades" className="mx-auto max-w-6xl space-y-10 px-4 py-20 sm:px-6">
        <SectionHeading
          id="unidades"
          eyebrow="Unidades"
          title={copy.homeUnitsTitle}
          body={copy.homeUnitsBody}
          linkHref="/servicios"
          linkLabel={copy.homeUnitsLink}
        />
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {units.map((unit, index) => {
            const Icon = iconForService(unit.id, index);
            return (
              <li key={unit.id} className="pub-reveal">
                <button
                  type="button"
                  onClick={() => openModal({ service: unit.modalServiceId })}
                  className="pub-card pub-card-interactive group flex h-full w-full flex-col items-start gap-5 p-7 text-left"
                >
                  <span className="pub-icon-tile size-14 rounded-2xl">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="space-y-2">
                    <span className="block text-lg font-semibold text-[#0A2A6B]">{unit.title}</span>
                    <span className="pub-lead block text-sm text-slate-600">{unit.description}</span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-[#033CA0]">
                    Solicitar
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="ofertas" className="bg-white py-20">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <SectionHeading
            id="ofertas"
            eyebrow="Servicios"
            title={copy.homeOffersTitle}
            body={copy.homeOffersBody}
            linkHref="/servicios"
            linkLabel={copy.homeOffersLink}
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {offers.map((item, index) => {
              const Icon = iconForService(item.id, index);
              return (
                <li key={item.id} className="pub-reveal">
                  <button
                    type="button"
                    onClick={() => openModal({ service: item.modalServiceId })}
                    className="pub-card pub-card-interactive flex h-full w-full flex-col items-start gap-4 bg-[#F4F8FC] p-6 text-left"
                  >
                    <span className="pub-icon-tile">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="space-y-1.5">
                      <span className="block text-base font-semibold text-[#0A2A6B]">{item.title}</span>
                      <span className="block text-sm leading-relaxed text-slate-600">{item.description}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="respaldo" className="pub-dark relative overflow-hidden bg-[#0A1F4D] py-20">
        <div className="pub-dots absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -bottom-32 size-[26rem] rounded-full bg-[#033CA0]/50 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <SectionHeading
            id="respaldo"
            tone="dark"
            eyebrow="Por qué Ávila"
            title={
              <>
                {copy.homeProofTitle}
                <strong className="text-[#6CC24A]">{copy.homeProofAccent}</strong>
              </>
            }
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {proofFacts.map((fact) => (
              <li key={fact.title} className="pub-glass-dark pub-reveal flex gap-4 rounded-2xl p-5">
                <span className="mt-1 size-2.5 shrink-0 rounded-full bg-[#6CC24A]" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-semibold text-white">{fact.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-sky-100">{fact.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="telemedicina" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="pub-card pub-reveal grid items-center gap-8 overflow-hidden p-8 sm:p-12 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <p className="pub-eyebrow">Telemedicina</p>
            <h2 id="telemedicina" className="pub-title text-3xl text-[#0A2A6B] sm:text-4xl">
              {copy.homeTeleTitle}
            </h2>
            <p className="pub-lead max-w-xl text-base text-slate-600">{copy.homeTeleBody}</p>
            <ul className="flex flex-wrap gap-2" aria-label="Canales de telemedicina">
              {TELE_CHANNELS.map((chip) => (
                <li key={chip} className="rounded-full bg-[#033CA0]/8 px-4 py-2 text-sm font-medium text-[#033CA0]">
                  {chip}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={() => openModal({ service: "telemedicine" })} className="pub-btn btn-green-gradient">
                <Video className="size-4" aria-hidden="true" />
                Consulta virtual
              </button>
              <a
                href={whatsAppHref("Hola Ávila GPS, quisiera información sobre telemedicina.")}
                target="_blank"
                rel="noopener noreferrer"
                className="pub-btn pub-btn-outline"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Escribir por WhatsApp
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            </div>
          </div>
          <div className="relative hidden aspect-square items-center justify-center rounded-3xl bg-gradient-to-br from-[#033CA0] to-[#0A1F4D] lg:col-span-2 lg:flex" aria-hidden="true">
            <span className="pub-ring absolute size-28 rounded-full bg-[#6CC24A]/40" />
            <span className="relative flex size-28 items-center justify-center rounded-full bg-[#6CC24A] text-white shadow-2xl">
              <Video className="size-12" />
            </span>
            <span className="absolute bottom-5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur">
              Disponible 24/7
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="mision" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="pub-dark pub-reveal relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-8 text-white sm:p-14">
          <div className="pub-dots absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative max-w-2xl space-y-4">
            <p className="pub-eyebrow">Nuestra misión</p>
            <h2 id="mision" className="pub-title text-3xl sm:text-4xl">
              {copy.homeMissionTitle}
            </h2>
            <p className="pub-lead text-base text-sky-100">{copy.homeMissionBody}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <PartnerCarousel />
      </section>

      <section aria-labelledby="cierre" className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <div className="pub-card pub-reveal space-y-5 p-10 text-center sm:p-14">
          <h2 id="cierre" className="pub-title text-3xl text-[#0A2A6B] sm:text-4xl">
            {copy.homeCloseTitle}
          </h2>
          <p className="pub-lead mx-auto max-w-lg text-base text-slate-600">{copy.homeCloseBody}</p>
          <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient h-12 px-8">
            {copy.homeCloseAction}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-10 text-center text-sm font-light text-slate-500">{copy.homeTagline}</p>
      </section>
    </div>
  );
}
