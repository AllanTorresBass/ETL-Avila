"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X } from "lucide-react";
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
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-3 z-40 px-3 transition-all duration-300 sm:top-5 sm:px-6">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2 transition-all duration-300 sm:px-6 sm:py-2.5 ${
          scrolled
            ? "border border-white/90 bg-white/90 shadow-xl shadow-[#033CA0]/10 backdrop-blur-xl"
            : "border border-white/70 bg-white/55 shadow-lg shadow-[#033CA0]/05 backdrop-blur-md"
        }`}
      >
        <Link href="/" className="group flex items-center py-0.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Ávila GPS Logo"
            className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-12 md:h-14"
          />
        </Link>
        <nav className="hidden items-center gap-6 px-4 py-1.5 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs transition-colors duration-200 ${
                  active ? "font-medium text-[#033CA0]" : "text-slate-600 hover:text-[#033CA0]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <a
            href={`tel:${site.contact.phone1}`}
            className="rounded-full p-2 text-slate-600 transition-colors hover:bg-white/60 hover:text-[#033CA0]"
            title="Llamar a Ávila GPS"
          >
            <Phone className="size-4" />
          </a>
          <button
            type="button"
            onClick={() => openModal()}
            className="btn-green-gradient flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-normal tracking-wide shadow-md"
          >
            Solicitar Atención
          </button>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => openModal()}
            className="btn-green-gradient rounded-full p-2 text-xs text-white sm:hidden"
            aria-label="Solicitar atención"
          >
            <Phone className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setDrawer((open) => !open)}
            className="flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-[#0A2A6B]"
            aria-label="Toggle menu"
          >
            {drawer ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {drawer ? (
        <div className="mx-auto mt-3 max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-2xl md:hidden">
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setDrawer(false)}
                  className={`rounded-full px-4 py-2 text-sm ${active ? "bg-[#033CA0]/10 font-medium text-[#033CA0]" : "text-slate-600"}`}
                >
                  {link.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setDrawer(false);
                openModal();
              }}
              className="btn-green-gradient mt-2 rounded-full px-4 py-2 text-xs text-white"
            >
              Solicitar Atención Médica
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
