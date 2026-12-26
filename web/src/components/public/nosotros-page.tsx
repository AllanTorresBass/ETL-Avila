"use client";

import { ArrowRight, Building2, CircleCheck, MapPin } from "lucide-react";
import { useAppointment } from "@/components/public/appointment-provider";
import { PageBanner } from "@/components/public/page-banner";
import { SectionHeading } from "@/components/public/section-heading";
import { visibleRows } from "@/lib/public-site";

export function NosotrosPage() {
  const { openModal, site } = useAppointment();
  const copy = site.copy;

  return (
    <div>
      <PageBanner title={copy.nosotrosBannerTitle} subtitle={copy.nosotrosBannerSubtitle} />

      <section aria-labelledby="historia" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="pub-card pub-reveal space-y-6 p-8 sm:p-12 lg:col-span-7">
            <p className="pub-eyebrow">Quiénes somos</p>
            <h2 id="historia" className="pub-title text-3xl text-[#0A2A6B] sm:text-4xl">
              {copy.nosotrosLead}
              <strong className="text-[#0F7A33]">{copy.nosotrosLeadAccent}</strong>
            </h2>
            <div className="space-y-4">
              <p className="pub-lead text-base text-slate-700">{copy.nosotrosBody1}</p>
              <p className="pub-lead text-base text-slate-700">{copy.nosotrosBody2}</p>
            </div>
            <ul className="grid grid-cols-1 gap-3 border-t border-[#0A2A6B]/10 pt-6 sm:grid-cols-2">
              {site.nosotrosPillars.map((pillar) => (
                <li key={pillar} className="flex items-start gap-3 text-sm font-medium text-[#0A2A6B]">
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                  {pillar}
                </li>
              ))}
            </ul>
          </div>
          <figure className="pub-dark pub-reveal relative flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl p-8 text-white sm:p-10 lg:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=800"
              alt="Fachada y pasillos de la clínica Ávila GPS"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1F4D] via-[#0A2A6B]/50 to-transparent" aria-hidden="true" />
            <figcaption className="relative z-10">
              <p className="text-xl font-semibold">{copy.nosotrosPhotoTitle}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-sky-100">
                <MapPin className="size-4" aria-hidden="true" />
                {copy.nosotrosPhotoPlace}
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section aria-label="Cifras publicadas" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <dl className="pub-dark pub-reveal relative grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white/15 text-white lg:grid-cols-4">
          {visibleRows(site.publishedStats).map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1 bg-gradient-to-br from-[#033CA0] to-[#0A2A6B] p-6 sm:p-8">
              <dd className="order-1 text-4xl font-light tracking-tight sm:text-5xl">{stat.value}</dd>
              <dt className="order-2 mt-2 text-sm font-semibold">{stat.label}</dt>
              <dd className="order-3 text-xs leading-relaxed text-sky-100">{stat.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="aliados" className="mx-auto max-w-6xl space-y-10 px-4 py-20 sm:px-6">
        <SectionHeading
          id="aliados"
          align="center"
          eyebrow="Red de aliados"
          title={copy.nosotrosAlliesTitle}
          body={copy.nosotrosAlliesBody}
        />
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRows(site.alliedClinics).map((clinic) => (
            <li key={clinic.name} className="pub-card pub-reveal flex items-start gap-4 p-5">
              <span className="pub-icon-tile">
                <Building2 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-[#0A2A6B]">{clinic.name}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {clinic.city} · {clinic.tag}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cta-nosotros" className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <div className="pub-card pub-reveal space-y-5 p-10 text-center sm:p-14">
          <h2 id="cta-nosotros" className="pub-title text-3xl text-[#0A2A6B] sm:text-4xl">
            {copy.nosotrosCtaTitle}
          </h2>
          <p className="pub-lead mx-auto max-w-lg text-base text-slate-600">{copy.nosotrosCtaBody}</p>
          <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient h-12 px-8">
            {copy.nosotrosCtaAction}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
