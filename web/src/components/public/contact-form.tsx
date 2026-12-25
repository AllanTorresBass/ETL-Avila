"use client";

import confetti from "canvas-confetti";
import { ChevronDown } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CONTACT, CONTACT_REQUIREMENTS, DOCUMENT_GROUPS, PARTNERS, WA_URL } from "@/lib/public-content";
import { contactMessage, openWhatsApp, whatsAppHref } from "@/lib/public-whatsapp";

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState("Consulta General");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [openGroup, setOpenGroup] = useState<string>("titular");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    confetti({
      particleCount: 70,
      spread: 60,
      colors: ["#6CC24A", "#0F7A33", "#5BB2F5", "#033CA0"],
    });
    openWhatsApp(
      contactMessage({
        name,
        phone,
        email,
        type,
        message,
        includeEmail: true,
        includeFooter: true,
      }),
    );
    setDone(true);
  }

  const fallback = whatsAppHref(
    contactMessage({
      name,
      phone,
      email,
      type,
      message,
      includeEmail: false,
      includeFooter: false,
    }),
  );

  return (
    <div className="space-y-12 pb-20">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="rounded-3xl border border-white bg-white/90 p-8 shadow-xl backdrop-blur-md lg:col-span-7">
            <h3 className="mb-6 text-2xl font-light text-[#0A2A6B]">Envíanos tu requerimiento</h3>
            {done ? (
              <div className="space-y-4 py-12 text-center">
                <p className="text-lg font-light text-[#0A2A6B]">¡Mensaje Enviado con Éxito!</p>
                <p className="mx-auto max-w-sm text-xs leading-relaxed text-slate-600">
                  Gracias, <strong className="font-semibold text-[#033CA0]">{name}</strong>. Hemos recibido tu mensaje.
                  Nos comunicaremos contigo al <strong className="font-semibold text-[#033CA0]">{phone}</strong> en la
                  brevedad posible.
                </p>
                <a
                  href={fallback}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-full border border-[#033CA0]/30 px-4 py-2 text-xs text-[#033CA0]"
                >
                  Abrir WhatsApp (0412-1716058)
                </a>
                <div>
                  <button
                    type="button"
                    onClick={() => setDone(false)}
                    className="text-xs text-slate-500 underline"
                  >
                    Enviar Otro Mensaje
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Nombre y Apellido *
                    <input
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Ej: Juan Pérez"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-600">
                    Teléfono de Contacto *
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="0412-1234567"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Correo Electrónico
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="ejemplo@correo.com"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-600">
                    Tipo de Requerimiento
                    <select
                      value={type}
                      onChange={(event) => setType(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
                    >
                      {CONTACT_REQUIREMENTS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-medium text-slate-600">
                  Mensaje o Consulta *
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Escribe tu consulta o requerimiento específico..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
                  />
                </label>
                <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs text-white">
                  Enviar mensaje
                </button>
              </form>
            )}
          </div>
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-5 rounded-3xl border border-white bg-white/90 p-6 shadow-xl backdrop-blur-md">
              <h3 className="text-xl font-light text-[#0A2A6B]">Información Directa</h3>
              <div className="space-y-4 text-xs font-light text-slate-700">
                <p>
                  <span className="block font-medium text-[#0A2A6B]">Sede Principal</span>
                  {CONTACT.address}
                </p>
                <p>
                  <span className="block font-medium text-[#0A2A6B]">Horario de Atención</span>
                  {CONTACT.hours}
                </p>
                <p>
                  <span className="block font-medium text-[#0A2A6B]">Teléfonos Directos</span>
                  {CONTACT.phone1} / {CONTACT.phone2}
                </p>
                <p>
                  <a href={`mailto:${CONTACT.email}`} className="text-[#033CA0]">
                    {CONTACT.email}
                  </a>
                </p>
                <a href={WA_URL} target="_blank" rel="noopener noreferrer" className="text-[#033CA0]">
                  WhatsApp Directo
                </a>
              </div>
            </div>
            <div className="h-64 overflow-hidden rounded-3xl border border-white bg-white/90 p-2 shadow-xl backdrop-blur-md">
              <iframe
                title="Google Maps Ávila GPS"
                src={CONTACT.mapsEmbed}
                className="h-full w-full rounded-2xl border-0"
                loading="lazy"
              />
            </div>
            <div className="space-y-3 rounded-3xl border border-white bg-white/90 p-6 shadow-xl">
              <h3 className="text-xl font-light text-[#0A2A6B]">Recaudos para la atención del paciente</h3>
              <p className="text-xs font-light text-slate-500">
                Documentación requerida para procesar la cobertura de asegurados y afiliados en consultas o ingresos.
              </p>
              {DOCUMENT_GROUPS.map((group) => (
                <div key={group.id} className="rounded-2xl border border-slate-100">
                  <button
                    type="button"
                    onClick={() => setOpenGroup((current) => (current === group.id ? "" : group.id))}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[#0A2A6B]"
                  >
                    {group.title}
                    <ChevronDown className={`size-4 transition-transform ${openGroup === group.id ? "rotate-180" : ""}`} />
                  </button>
                  {openGroup === group.id ? (
                    <ul className="space-y-1 px-4 pb-3 text-xs font-light text-slate-600">
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="mb-4 text-2xl font-light text-[#0A2A6B]">Nuestra Red de Clientes y Aseguradoras</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PARTNERS.map((item) => (
            <div key={item.name} className="rounded-xl border border-slate-100 bg-white p-3 text-center shadow-sm">
              <h5 className="truncate text-xs font-normal text-[#0A2A6B]">{item.name}</h5>
              <span className="block text-[10px] font-light text-slate-400">{item.sector}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
