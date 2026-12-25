"use client";

import { PARTNERS, SERVICE_ROWS, isInsurerSector } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";
import { PageBanner } from "@/components/public/page-banner";

export function ServiciosPage() {
  const { openModal } = useAppointment();
  const insurers = PARTNERS.filter((item) => isInsurerSector(item.sector));
  const companies = PARTNERS.filter((item) => !isInsurerSector(item.sector));

  return (
    <div className="space-y-16 pb-20">
      <PageBanner
        title="Portafolio Médico Integral & Especializado"
        subtitle="Atención médica de primera categoría en tu hogar, en nuestras instalaciones y en nuestra red de centros aliados."
      />
      <section className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        {SERVICE_ROWS.map((row, index) => {
          const imageFirst = index % 2 === 0;
          return (
            <article
              key={row.id}
              className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-white bg-white/90 p-6 shadow-xl sm:p-10 lg:grid-cols-12"
            >
              <div className={`lg:col-span-5 ${imageFirst ? "lg:order-1" : "lg:order-2"}`}>
                <div className="relative h-64 overflow-hidden rounded-2xl border border-slate-100 shadow-lg sm:h-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={row.image} alt={row.title} className="h-full w-full object-cover" />
                </div>
              </div>
              <div className={`space-y-4 lg:col-span-7 ${imageFirst ? "lg:order-2" : "lg:order-1"}`}>
                {row.badge ? <p className="text-xs font-medium tracking-wider text-[#5BB2F5] uppercase">{row.badge}</p> : null}
                <h2 className="text-2xl font-light text-[#0A2A6B]">{row.title}</h2>
                <p className="text-sm font-light text-slate-600">{row.full}</p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {row.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => openModal({ service: row.modalServiceId })}
                  className="btn-green-gradient rounded-full px-5 py-2.5 text-xs"
                >
                  Solicitar {row.title}
                </button>
              </div>
            </article>
          );
        })}
      </section>
      <section id="aseguradoras-empresas" className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        <h2 className="text-2xl font-light text-[#0A2A6B] sm:text-3xl">Compañías Aseguradoras y Empresas</h2>
        <div>
          <h3 className="text-xl font-medium text-[#0A2A6B]">Compañías Aseguradoras</h3>
          <p className="text-xs text-slate-500">Gestión ágil para asegurados</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {insurers.map((item) => (
              <div key={item.name} className="rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5 text-sm text-[#0A2A6B]">
                {item.name}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => openModal()} className="btn-green-gradient mt-4 rounded-full px-5 py-2.5 text-xs">
            Solicitar atención por póliza de seguro
          </button>
        </div>
        <div>
          <h3 className="text-xl font-medium text-[#0A2A6B]">Empresas e Instituciones</h3>
          <p className="text-xs text-slate-500">Convenios corporativos y medicina ocupacional</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {companies.map((item) => (
              <div key={item.name} className="rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5 text-sm text-[#0A2A6B]">
                {item.name}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openModal({ service: "occupational-medicine" })}
            className="btn-green-gradient mt-4 rounded-full px-5 py-2.5 text-xs"
          >
            Solicitar convenio empresarial o Medicina Ocupacional
          </button>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-8 text-center text-white">
          <h2 className="text-2xl font-light">¿Necesitas una consulta inmediata?</h2>
          <p className="mt-2 text-xs font-normal text-sky-100 sm:text-sm">
            Atención médica en tu hogar, en nuestras instalaciones y telemedicina oportuna cuando lo necesites.
          </p>
          <button type="button" onClick={() => openModal()} className="btn-green-gradient mt-6 rounded-full px-5 py-2.5 text-xs">
            Agendar Ahora
          </button>
        </div>
      </section>
    </div>
  );
}
