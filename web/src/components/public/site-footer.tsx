"use client";

import Link from "next/link";
import { NAV_LINKS, PORTAL_LINKS } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";

export function PublicSiteFooter() {
  const { site } = useAppointment();
  const contact = site.contact;
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#0A1F4D] pt-14 pb-8 text-white">
      <div className="pointer-events-none absolute top-0 left-1/4 size-96 rounded-full bg-[#033CA0]/20 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 bottom-0 size-96 rounded-full bg-[#6CC24A]/10 blur-3xl" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Ávila Gestión Profesional de Salud"
                className="h-12 w-auto object-contain brightness-0 invert drop-shadow-sm sm:h-14"
              />
            </Link>
            <p className="max-w-xs text-xs leading-relaxed font-light text-sky-200/80">{site.copy.footerBlurb}</p>
            <div className="flex gap-3 text-xs text-sky-200/80">
              <a href={contact.instagramUrl} className="hover:text-[#6CC24A]" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
              <a href={`mailto:${contact.email}`} className="hover:text-[#6CC24A]">
                Email
              </a>
            </div>
          </div>
          <div>
            <p className="mb-4 text-xs font-medium tracking-wider text-sky-300 uppercase">Navegación</p>
            <ul className="space-y-2.5 text-xs font-light text-sky-200/80">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-[#6CC24A]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-4 text-xs font-medium tracking-wider text-sky-300 uppercase">Contacto Directo</p>
            <ul className="space-y-2.5 text-xs font-light text-sky-200/80">
              <li>{contact.address}</li>
              <li>
                {contact.phone1} / {contact.phone2}
              </li>
              <li>
                <a href={`mailto:${contact.email}`} className="hover:text-[#6CC24A]">
                  {contact.email}
                </a>
              </li>
              <li>{contact.instagram}</li>
            </ul>
            <p className="mt-6 mb-3 text-xs font-medium tracking-wider text-sky-300 uppercase">Accesos</p>
            <ul className="space-y-2.5 text-xs font-light text-sky-200/80">
              {PORTAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-[#6CC24A]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-center text-[11px] font-light text-sky-200/70">
          © 2026 Ávila Gestión Profesional de Salud. Todos los derechos reservados. | Hecho por Legaint Corporation
        </p>
      </div>
    </footer>
  );
}
