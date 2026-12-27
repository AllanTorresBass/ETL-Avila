"use client";

import confetti from "canvas-confetti";
import { CheckCircle2, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { WA_URL } from "@/lib/public-content";
import { visibleRows } from "@/lib/public-site";
import { contactMessage, openWhatsApp, whatsAppHref } from "@/lib/public-whatsapp";
import { useAppointment } from "@/components/public/appointment-provider";
import { partnerInitials } from "@/components/public/partner-carousel";
import { SectionHeading } from "@/components/public/section-heading";

export function ContactForm() {
  const { site } = useAppointment();
  const contact = site.contact;
  const requirements = visibleRows(site.contactRequirements);
  const documents = visibleRows(site.documentGroups);
  const partners = visibleRows(site.partners);
  const uid = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState(requirements[0]?.value ?? "Consulta General");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [openGroup, setOpenGroup] = useState<string>(documents[0]?.id ?? "titular");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      confetti({
        particleCount: 70,
        spread: 60,
        colors: ["#6CC24A", "#0F7A33", "#5BB2F5", "#033CA0"],
      });
    }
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

  const infoRows = [
    { icon: MapPin, label: "Sede Principal", value: contact.address },
    { icon: Clock, label: "Horario de Atención", value: contact.hours },
  ];

  return (
    <div className="pb-24">
      <section aria-label="Formulario e información de contacto" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="pub-card p-7 sm:p-10 lg:sticky lg:top-28 lg:col-span-7">
            <h2 className="pub-title mb-2 text-3xl text-[#0A2A6B]">{site.copy.contactoFormTitle}</h2>
            <p className="mb-8 text-sm text-slate-600">
              Escríbenos y te responderemos por WhatsApp. Los campos con * son obligatorios.
            </p>
            {done ? (
              <div role="status" className="space-y-5 py-8 text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#6CC24A]/15 text-[#0F7A33]">
                  <CheckCircle2 className="size-8" aria-hidden="true" />
                </span>
                <h3 className="text-2xl font-semibold text-[#0A2A6B]">¡Mensaje Enviado con Éxito!</h3>
                <p className="pub-lead mx-auto max-w-sm text-sm text-slate-600">
                  Gracias, <strong className="font-semibold text-[#033CA0]">{name}</strong>. Hemos recibido tu mensaje.
                  Nos comunicaremos contigo al <strong className="font-semibold text-[#033CA0]">{phone}</strong> en la
                  brevedad posible.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <a href={fallback} target="_blank" rel="noopener noreferrer" className="pub-btn pub-btn-outline">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Abrir WhatsApp ({contact.phone1})
                    <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  </a>
                  <button type="button" onClick={() => setDone(false)} className="pub-btn text-slate-600 underline">
                    Enviar otro mensaje
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${uid}-name`} className="pub-label">
                      Nombre y Apellido *
                    </label>
                    <input
                      id={`${uid}-name`}
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Ej: Juan Pérez"
                      className="pub-field"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${uid}-phone`} className="pub-label">
                      Teléfono de Contacto *
                    </label>
                    <input
                      id={`${uid}-phone`}
                      required
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="0412-1234567"
                      className="pub-field"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${uid}-email`} className="pub-label">
                      Correo Electrónico
                    </label>
                    <input
                      id={`${uid}-email`}
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="ejemplo@correo.com"
                      className="pub-field"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${uid}-type`} className="pub-label">
                      Tipo de Requerimiento
                    </label>
                    <select
                      id={`${uid}-type`}
                      value={type}
                      onChange={(event) => setType(event.target.value)}
                      className="pub-field"
                    >
                      {requirements.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor={`${uid}-msg`} className="pub-label">
                    Mensaje o Consulta *
                  </label>
                  <textarea
                    id={`${uid}-msg`}
                    required
                    rows={5}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Escribe tu consulta o requerimiento específico..."
                    className="pub-field resize-y"
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <button type="submit" className="pub-btn btn-green-gradient h-12 px-8">
                    <Send className="size-4" aria-hidden="true" />
                    Enviar mensaje
                  </button>
                  <p className="text-xs text-slate-500">Al enviar se abrirá WhatsApp. No guardamos tus datos.</p>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="pub-card space-y-6 p-7">
              <h2 className="text-xl font-semibold text-[#0A2A6B]">{site.copy.contactoInfoTitle}</h2>
              <ul className="space-y-5">
                {infoRows.map((row) => (
                  <li key={row.label} className="flex gap-4">
                    <span className="pub-icon-tile">
                      <row.icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{row.label}</p>
                      <p className="mt-0.5 text-sm text-[#0A2A6B]">{row.value}</p>
                    </div>
                  </li>
                ))}
                <li className="flex gap-4">
                  <span className="pub-icon-tile">
                    <Phone className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Teléfonos Directos</p>
                    <p className="mt-0.5 text-sm text-[#0A2A6B]">
                      <a href={`tel:${contact.phone1}`} className="hover:text-[#033CA0] hover:underline">
                        {contact.phone1}
                      </a>{" "}
                      /{" "}
                      <a href={`tel:${contact.phone2}`} className="hover:text-[#033CA0] hover:underline">
                        {contact.phone2}
                      </a>
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="pub-icon-tile">
                    <Mail className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Correo</p>
                    <a href={`mailto:${contact.email}`} className="mt-0.5 block text-sm break-all text-[#033CA0] hover:underline">
                      {contact.email}
                    </a>
                  </div>
                </li>
              </ul>
              <a href={WA_URL} target="_blank" rel="noopener noreferrer" className="pub-btn btn-green-gradient w-full">
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp Directo
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            </div>

            <div className="pub-card h-72 overflow-hidden p-2">
              <iframe
                title="Mapa de la sede de Ávila GPS en Google Maps"
                src={contact.mapsEmbed}
                className="size-full rounded-[1.1rem] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="pub-card space-y-4 p-7">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-[#0A2A6B]">{site.copy.contactoDocsTitle}</h2>
                <p className="text-sm text-slate-600">{site.copy.contactoDocsBody}</p>
              </div>
              <div className="space-y-2">
                {documents.map((group) => {
                  const expanded = openGroup === group.id;
                  return (
                    <div key={group.id} className="overflow-hidden rounded-2xl border border-[#0A2A6B]/10">
                      <h3>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`${uid}-${group.id}`}
                          onClick={() => setOpenGroup((current) => (current === group.id ? "" : group.id))}
                          className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[#0A2A6B] hover:bg-[#F4F8FC]"
                        >
                          {group.title}
                          <ChevronDown
                            className={`size-4 shrink-0 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      <div
                        id={`${uid}-${group.id}`}
                        role="region"
                        aria-label={group.title}
                        hidden={!expanded}
                        className="border-t border-[#0A2A6B]/10 bg-[#F4F8FC] px-4 py-3"
                      >
                        <ul className="space-y-2 text-sm text-slate-700">
                          {group.items.map((item) => (
                            <li key={item} className="flex gap-2.5">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#6CC24A]" aria-hidden="true" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="convenios-contacto" className="mx-auto max-w-6xl space-y-8 px-4 pt-20 sm:px-6">
        <SectionHeading id="convenios-contacto" eyebrow="Convenios" title={site.copy.contactoPartnersTitle} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {partners.map((item) => (
            <li key={item.name} className="pub-card flex items-center gap-3 rounded-2xl p-3.5">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#033CA0]/8 text-xs font-semibold text-[#033CA0]"
                aria-hidden="true"
              >
                {partnerInitials(item.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0A2A6B]">{item.name}</p>
                <p className="truncate text-xs text-slate-500">{item.sector}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
