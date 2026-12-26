"use client";

import confetti from "canvas-confetti";
import { CheckCircle2, Home, Hospital, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { appointmentMessage, openWhatsApp, whatsAppHref } from "@/lib/public-whatsapp";
import { visibleRows, type PublicAppointmentService, type PublicDoctor } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";

function initialServiceId(services: PublicAppointmentService[], service?: string) {
  if (service && services.some((item) => item.id === service)) return service;
  return services[0]?.id ?? "";
}

function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function AppointmentForm({
  initialService,
  initialDoctor,
  onClose,
}: {
  initialService?: string;
  initialDoctor?: string;
  onClose: () => void;
}) {
  const { site } = useAppointment();
  const uid = useId();
  const services = visibleRows(site.appointmentServices);
  const doctors = visibleRows(site.doctors);
  const specialist = initialDoctor && doctors.some((item) => item.name === initialDoctor) ? initialDoctor : "";
  const [serviceId, setServiceId] = useState(initialServiceId(services, initialService));
  const [modality, setModality] = useState<"home" | "clinic">("home");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cedula, setCedula] = useState("");
  const [date, setDate] = useState("");
  const [doctor, setDoctor] = useState(specialist);
  const [done, setDone] = useState(false);

  const serviceLabel = services.find((item) => item.id === serviceId)?.label ?? serviceId;
  const body = appointmentMessage({
    name,
    phone,
    cedula,
    service: serviceLabel,
    specialist: doctor,
    modality,
    date,
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      confetti({
        particleCount: 90,
        spread: 70,
        colors: ["#6CC24A", "#0F7A33", "#5BB2F5", "#033CA0"],
      });
    }
    openWhatsApp(body);
    setDone(true);
  }

  if (done) {
    return (
      <div role="status" className="space-y-4 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#6CC24A]/15 text-[#0F7A33]">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h3 className="text-2xl font-semibold text-[#0A2A6B]">¡Solicitud Registrada!</h3>
        <p className="pub-lead mx-auto max-w-sm text-sm text-slate-600">
          Gracias, <strong className="font-semibold text-[#033CA0]">{name}</strong>. Nuestro equipo de
          coordinación médica se pondrá en contacto contigo al{" "}
          <strong className="font-semibold text-[#033CA0]">{phone}</strong>.
        </p>
        <p className="text-sm text-slate-500">
          {serviceLabel}
          {doctor ? ` · ${doctor}` : ""} · {modality === "home" ? "En el Hogar" : "En Consultorio"}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={whatsAppHref(body)} target="_blank" rel="noopener noreferrer" className="pub-btn pub-btn-outline">
            Abrir WhatsApp ({site.contact.phone1})
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
          <button type="button" onClick={onClose} className="pub-btn btn-green-gradient">
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  const modalities = [
    { value: "home", label: "En el Hogar", icon: Home },
    { value: "clinic", label: "En Consultorio", icon: Hospital },
  ] as const;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-service`} className="pub-label">
          Servicio Requerido *
        </label>
        <select
          id={`${uid}-service`}
          required
          value={serviceId}
          onChange={(event) => setServiceId(event.target.value)}
          className="pub-field"
        >
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="pub-label">Modalidad de Atención</legend>
        <div className="grid grid-cols-2 gap-2">
          {modalities.map((item) => (
            <label key={item.value} className="relative cursor-pointer">
              <input
                type="radio"
                name={`${uid}-modality`}
                value={item.value}
                checked={modality === item.value}
                onChange={() => setModality(item.value)}
                className="peer sr-only"
              />
              <span className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#cdd8ea] bg-white px-3 text-sm text-slate-600 transition-colors peer-checked:border-[#033CA0] peer-checked:bg-[#033CA0]/10 peer-checked:font-semibold peer-checked:text-[#033CA0] peer-focus-visible:ring-2 peer-focus-visible:ring-[#033CA0] peer-focus-visible:ring-offset-2">
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-name`} className="pub-label">
            Nombre del Paciente *
          </label>
          <input
            id={`${uid}-name`}
            required
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre y Apellido"
            className="pub-field"
          />
        </div>
        <div>
          <label htmlFor={`${uid}-phone`} className="pub-label">
            Teléfono (WhatsApp) *
          </label>
          <input
            id={`${uid}-phone`}
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0412-0000000"
            className="pub-field"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-cedula`} className="pub-label">
            Cédula de Identidad
          </label>
          <input
            id={`${uid}-cedula`}
            value={cedula}
            onChange={(event) => setCedula(event.target.value)}
            placeholder="V-12.345.678"
            className="pub-field"
          />
        </div>
        <div>
          <label htmlFor={`${uid}-date`} className="pub-label">
            Fecha Preferida
          </label>
          <input
            id={`${uid}-date`}
            type="date"
            min={todayLocal()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="pub-field"
          />
        </div>
      </div>
      <div>
        <label htmlFor={`${uid}-doctor`} className="pub-label">
          Especialista de preferencia (Opcional)
        </label>
        <select id={`${uid}-doctor`} value={doctor} onChange={(event) => setDoctor(event.target.value)} className="pub-field">
          <option value="">-- Triaje por Ávila GPS --</option>
          {doctors.map((item: PublicDoctor) => (
            <option key={item.id} value={item.name}>
              {item.name} · {item.specialty}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="pub-btn btn-green-gradient h-12 w-full">
        Enviar solicitud
      </button>
      <p className="text-center text-xs text-slate-500">Se abrirá WhatsApp con tu solicitud. No guardamos tus datos.</p>
    </form>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AppointmentModal() {
  const { open, service, specialist, closeModal } = useAppointment();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    const frame = window.requestAnimationFrame(() => {
      const first = focusable().find((el) => el.tagName === "SELECT" || el.tagName === "INPUT") ?? focusable()[0];
      first?.focus();
    });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus?.();
    };
  }, [open, closeModal]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        className="pub-enter fixed inset-0 bg-[#0A1F4D]/70 backdrop-blur-md"
        aria-label="Cerrar ventana"
        onClick={closeModal}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="pub-enter relative z-10 my-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={closeModal}
          className="absolute top-3 right-3 z-20 flex size-11 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm hover:bg-slate-100 md:bg-slate-100"
          aria-label="Cerrar ventana"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="pub-dark relative flex flex-col justify-end overflow-hidden bg-gradient-to-br from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-6 pt-14 text-white sm:p-8 md:col-span-5 md:justify-center md:pt-8">
            <div className="pub-dots absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <p className="pub-eyebrow">Ávila GPS</p>
              <h2 id={titleId} className="pub-title mt-3 text-2xl sm:text-3xl">
                Solicitud de Atención Médica
              </h2>
              <p className="mt-3 hidden text-sm leading-relaxed text-sky-100 md:block">
                Completa los datos y enviaremos tu solicitud por WhatsApp al equipo de coordinación.
              </p>
            </div>
          </div>
          <div className="bg-[#F4F8FC] p-6 sm:p-8 md:col-span-7">
            <AppointmentForm
              key={`${service ?? ""}:${specialist ?? ""}`}
              initialService={service}
              initialDoctor={specialist}
              onClose={closeModal}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
