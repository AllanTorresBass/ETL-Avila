"use client";

import { ArrowRight, CircleCheck } from "lucide-react";
import { isInsurerSector } from "@/lib/public-content";
import { visibleRows, type PublicPartner } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";
import { PageBanner } from "@/components/public/page-banner";
import { partnerInitials } from "@/components/public/partner-carousel";
import { SectionHeading } from "@/components/public/section-heading";

function PartnerGroup({
  title,
  body,
  items,
  action,
  onAction,
}: {
  title: string;
  body: string;
  items: PublicPartner[];
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="pub-card pub-reveal flex flex-col gap-6 p-7 sm:p-9">
      <div className="space-y-2">
        <h3 className="text-xl font-semibold text-[#0A2A6B]">{title}</h3>
        <p className="text-sm leading-relaxed text-slate-600">{body}</p>
      </div>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.name} className="flex items-center gap-3 rounded-2xl bg-[#F4F8FC] p-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-semibold text-[#033CA0]"
              aria-hidden="true"
            >
              {partnerInitials(item.name)}
            </span>
            <span className="text-sm font-medium text-[#0A2A6B]">{item.name}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onAction} className="pub-btn btn-green-gradient mt-auto self-start">
        {action}
        <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ServiciosPage() {
  const { openModal, site } = useAppointment();
  const copy = site.copy;
  const rows = visibleRows(site.serviceRows);
  const partners = visibleRows(site.partners);
  const insurers = partners.filter((item) => isInsurerSector(item.sector));
  const companies = partners.filter((item) => !isInsurerSector(item.sector));

  return (
    <div>
      <PageBanner title={copy.serviciosBannerTitle} subtitle={copy.serviciosBannerSubtitle} />

      <nav aria-label="Ir a un servicio" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <ul className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap">
          {rows.map((row) => (
            <li key={row.id} className="shrink-0">
              <a href={`#${row.id}`} className="pub-chip">
                {row.title}
              </a>
            </li>
          ))}
          <li className="shrink-0">
            <a href="#aseguradoras-empresas" className="pub-chip">
              Convenios
            </a>
          </li>
        </ul>
      </nav>

      <section aria-label="Servicios" className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        {rows.map((row, index) => {
          const imageFirst = index % 2 === 0;
          return (
            <article
              key={row.id}
              id={row.id}
              className="pub-card pub-reveal grid scroll-mt-28 grid-cols-1 items-center gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:gap-12"
            >
              <div className={`lg:col-span-5 ${imageFirst ? "lg:order-1" : "lg:order-2"}`}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#033CA0]/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={row.image}
                    alt={`${row.title}: imagen ilustrativa`}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  {row.badge ? (
                    <span className="absolute top-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#033CA0] shadow-md">
                      {row.badge}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className={`space-y-5 lg:col-span-7 ${imageFirst ? "lg:order-2" : "lg:order-1"}`}>
                <h2 className="pub-title text-3xl text-[#0A2A6B]">{row.title}</h2>
                <p className="pub-lead text-base text-slate-600">{row.full}</p>
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {row.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                      {bullet}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => openModal({ service: row.modalServiceId })}
                  className="pub-btn btn-green-gradient"
                >
                  Solicitar {row.title}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section
        id="aseguradoras-empresas"
        aria-labelledby="convenios-titulo"
        className="mx-auto max-w-6xl scroll-mt-28 space-y-10 px-4 py-14 sm:px-6"
      >
        <SectionHeading id="convenios-titulo" eyebrow="Convenios" title={copy.serviciosPartnersTitle} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PartnerGroup
            title={copy.serviciosInsurersTitle}
            body={copy.serviciosInsurersBody}
            items={insurers}
            action={copy.serviciosInsurersAction}
            onAction={() => openModal()}
          />
          <PartnerGroup
            title={copy.serviciosCompaniesTitle}
            body={copy.serviciosCompaniesBody}
            items={companies}
            action={copy.serviciosCompaniesAction}
            onAction={() => openModal({ service: "occupational-medicine" })}
          />
        </div>
      </section>

      <section aria-labelledby="cta-servicios" className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6">
        <div className="pub-dark pub-reveal relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-10 text-center text-white sm:p-14">
          <div className="pub-dots absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative space-y-4">
            <h2 id="cta-servicios" className="pub-title text-3xl sm:text-4xl">
              {copy.serviciosCtaTitle}
            </h2>
            <p className="pub-lead mx-auto max-w-xl text-base text-sky-100">{copy.serviciosCtaBody}</p>
            <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient mt-2 h-12 px-8">
              {copy.serviciosCtaAction}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
