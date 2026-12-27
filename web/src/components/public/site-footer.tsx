"use client";

import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { NAV_LINKS, PORTAL_LINKS } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";
import { EcgLine } from "@/components/public/ecg-line";

export function PublicSiteFooter() {
  const { site, openModal } = useAppointment();
  const contact = site.contact;
  return (
    <footer className="pub-dark relative overflow-hidden bg-[#0A1F4D] pt-16 pb-8 text-white">
      <div className="pub-dots pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full bg-[#033CA0]/30 blur-3xl" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/10 pb-10 md:flex-row md:items-center">
          <p className="pub-title max-w-xl text-2xl text-white sm:text-3xl">{site.copy.homeTagline}</p>
          <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient">
            {site.copy.homeCloseAction}
          </button>
        </div>
        <EcgLine className="my-8 opacity-50" />
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-block" aria-label="Ávila GPS, ir al inicio">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Ávila Gestión Profesional de Salud"
                width={578}
                height={215}
                loading="lazy"
                className="h-14 w-auto object-contain brightness-0 invert"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-sky-100/80">{site.copy.footerBlurb}</p>
            <a
              href={contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-sm text-sky-100 transition-colors hover:border-[#6CC24A] hover:text-[#6CC24A]"
            >
              {contact.instagram}
              <span className="sr-only"> (se abre en una pestaña nueva)</span>
            </a>
          </div>
          <nav aria-label="Navegación del pie" className="md:col-span-2">
            <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-sky-300 uppercase">Navegación</p>
            <ul className="space-y-1 text-sm text-sky-100/85">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-9 items-center transition-colors hover:text-[#6CC24A]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="md:col-span-5">
            <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-sky-300 uppercase">Contacto directo</p>
            <ul className="space-y-3 text-sm text-sky-100/85">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                {contact.address}
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                {contact.hours}
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                <span>
                  <a href={`tel:${contact.phone1}`} className="hover:text-[#6CC24A]">
                    {contact.phone1}
                  </a>{" "}
                  /{" "}
                  <a href={`tel:${contact.phone2}`} className="hover:text-[#6CC24A]">
                    {contact.phone2}
                  </a>
                </span>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-[#6CC24A]" aria-hidden="true" />
                <a href={`mailto:${contact.email}`} className="break-all hover:text-[#6CC24A]">
                  {contact.email}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center gap-3 border-t border-white/10 pt-6 pb-16 text-center text-xs text-sky-200/70 sm:pb-0">
          <nav aria-label="Accesos por perfil" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <span className="font-semibold tracking-wider text-sky-300 uppercase">Accesos</span>
            {PORTAL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-9 items-center hover:text-[#6CC24A]">
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-balance">© 2026 Ávila Gestión Profesional de Salud. Todos los derechos reservados. | Hecho por Legaint Corporation</p>
        </div>
      </div>
    </footer>
  );
}
