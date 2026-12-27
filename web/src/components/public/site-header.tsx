"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Phone, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NAV_LINKS } from "@/lib/public-content";
import { useAppointment } from "@/components/public/appointment-provider";

export function PublicSiteHeader() {
  const pathname = usePathname();
  const { openModal, site } = useAppointment();
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  return (
    <header className="fixed inset-x-0 top-3 z-40 px-3 sm:top-5 sm:px-6">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full px-3 py-2 transition-all duration-300 sm:px-5 ${
          scrolled
            ? "border border-white bg-white/90 shadow-xl shadow-[#033CA0]/15 backdrop-blur-xl"
            : "border border-white/70 bg-white/60 shadow-lg shadow-[#033CA0]/10 backdrop-blur-md"
        }`}
      >
        <Link href="/" className="group flex shrink-0 items-center rounded-full py-0.5 pl-1" aria-label="Ávila GPS, ir al inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Ávila Gestión Profesional de Salud"
            width={578}
            height={215}
            className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-12"
          />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative whitespace-nowrap rounded-full px-2.5 py-2 text-sm transition-colors duration-200 lg:px-4 ${
                  active ? "font-semibold text-[#033CA0]" : "text-slate-600 hover:text-[#033CA0]"
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2.5 -bottom-0.5 lg:inset-x-4 h-0.5 origin-left rounded-full bg-[#6CC24A] transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href={`tel:${site.contact.phone1}`}
            className="hidden size-10 items-center justify-center rounded-full text-[#0A2A6B] transition-colors hover:bg-[#033CA0]/10 sm:flex"
            aria-label={`Llamar al ${site.contact.phone1}`}
          >
            <Phone className="size-4" aria-hidden="true" />
          </a>
          <Link
            href="/portal/entrar"
            className="flex size-10 items-center justify-center rounded-full border border-[#033CA0]/25 bg-white/80 text-[#033CA0] transition-colors hover:bg-[#033CA0] hover:text-white lg:hidden"
            aria-label="Mi portal de clientes"
          >
            <UserRound className="size-4" aria-hidden="true" />
          </Link>
          <Link href="/portal/entrar" className="pub-btn pub-btn-outline hidden px-4 lg:inline-flex">
            <UserRound className="size-4" aria-hidden="true" />
            Mi portal
          </Link>
          <button type="button" onClick={() => openModal()} className="pub-btn btn-green-gradient hidden px-5 sm:inline-flex">
            Solicitar Atención
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="pub-btn btn-green-gradient px-4 text-xs sm:hidden"
          >
            Solicitar
          </button>
          <button
            type="button"
            onClick={() => setDrawer((open) => !open)}
            className="flex size-11 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-[#0A2A6B] lg:hidden"
            aria-label={drawer ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={drawer}
            aria-controls="menu-movil"
          >
            {drawer ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {drawer ? (
        <>
          <button
            type="button"
            aria-label="Cerrar menú"
            tabIndex={-1}
            onClick={() => setDrawer(false)}
            className="fixed inset-0 -z-10 bg-[#0A1F4D]/40 backdrop-blur-sm lg:hidden"
          />
          <nav
            id="menu-movil"
            aria-label="Menú móvil"
            className="pub-enter mx-auto mt-3 max-w-md rounded-3xl border border-white bg-white/95 p-4 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setDrawer(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-12 items-center rounded-2xl px-4 text-base ${
                        active ? "bg-[#033CA0]/10 font-semibold text-[#033CA0]" : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/portal/entrar"
              onClick={() => setDrawer(false)}
              className="mt-3 flex min-h-14 items-center gap-3 rounded-2xl bg-[#0A2A6B] px-4 text-white"
            >
              <UserRound className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold">Mi portal de clientes</span>
                <span className="text-xs text-sky-100">Citas, facturas y estudios</span>
              </span>
              <ArrowRight className="ml-auto size-4" aria-hidden="true" />
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={`tel:${site.contact.phone1}`} className="pub-btn pub-btn-outline text-sm">
                <Phone className="size-4" aria-hidden="true" />
                Llamar
              </a>
              <button
                type="button"
                onClick={() => {
                  setDrawer(false);
                  openModal();
                }}
                className="pub-btn btn-green-gradient text-sm"
              >
                Solicitar
              </button>
            </div>
          </nav>
        </>
      ) : null}
    </header>
  );
}
