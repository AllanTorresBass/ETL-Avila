"use client";

import confetti from "canvas-confetti";
import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { appointmentMessage, openWhatsApp, whatsAppHref } from "@/lib/public-whatsapp";
import { visibleRows, type PublicAppointmentService, type PublicDoctor } from "@/lib/public-site";
import { useAppointment } from "@/components/public/appointment-provider";

function initialServiceId(services: PublicAppointmentService[], service?: string) {
  if (service && services.some((item) => item.id === service)) return service;
  return services[0]?.id ?? "";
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
  const services = visibleRows(site.appointmentServices);
  const doctors = visibleRows(site.doctors);
  const specialist =
    initialDoctor && doctors.some((item) => item.name === initialDoctor) ? initialDoctor : "";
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
    confetti({
      particleCount: 90,
      spread: 70,
      colors: ["#6CC24A", "#0F7A33", "#5BB2F5", "#033CA0"],
    });
    openWhatsApp(body);
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-lg font-normal text-[#0A2A6B]">¡Solicitud Registrada!</p>
        <p className="mx-auto max-w-sm text-xs leading-relaxed text-slate-600">
          Gracias, <strong className="font-semibold text-[#033CA0]">{name}</strong>. Nuestro equipo de
          coordinación médica se pondrá en contacto contigo al{" "}
          <strong className="font-semibold text-[#033CA0]">{phone}</strong>.
        </p>
        <p className="text-xs text-slate-500">
          {serviceLabel}
          {doctor ? ` · ${doctor}` : ""} · {modality === "home" ? "En el Hogar" : "En Consultorio"}
        </p>
        <a
          href={whatsAppHref(body)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-full border border-[#033CA0]/30 px-4 py-2 text-xs text-[#033CA0]"
        >
          Abrir WhatsApp ({site.contact.phone1})
        </a>
        <button type="button" onClick={onClose} className="btn-green-gradient rounded-full px-5 py-2.5 text-xs text-white">
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-xs font-medium text-slate-600">
        Servicio Requerido *
        <select
          required
          value={serviceId}
          onChange={(event) => setServiceId(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0A2A6B] outline-none focus:ring-2 focus:ring-[#6CC24A]"
        >
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="mb-1 text-xs font-medium text-slate-600">Modalidad de Atención</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setModality("home")}
            className={`rounded-xl border px-3 py-2 text-xs ${
              modality === "home"
                ? "border-[#033CA0] bg-[#033CA0]/10 font-medium text-[#033CA0]"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            En el Hogar
          </button>
          <button
            type="button"
            onClick={() => setModality("clinic")}
            className={`rounded-xl border px-3 py-2 text-xs ${
              modality === "clinic"
                ? "border-[#033CA0] bg-[#033CA0]/10 font-medium text-[#033CA0]"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            En Consultorio
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-slate-600">
          Nombre del Paciente *
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre y Apellido"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
          />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Teléfono (WhatsApp) *
          <input
            required
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0412-0000000"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
          />
        </label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-slate-600">
          Cédula de Identidad
          <input
            value={cedula}
            onChange={(event) => setCedula(event.target.value)}
            placeholder="V-12.345.678"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
          />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Fecha Preferida
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
          />
        </label>
      </div>
      <label className="block text-xs font-medium text-slate-600">
        Especialista de preferencia (Opcional)
        <select
          value={doctor}
          onChange={(event) => setDoctor(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#6CC24A]"
        >
          <option value="">-- Triaje por Ávila GPS --</option>
          {doctors.map((item: PublicDoctor) => (
            <option key={item.id} value={item.name}>
              {item.name} · {item.specialty}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn-green-gradient w-full rounded-full px-5 py-2.5 text-xs text-white">
        Enviar solicitud
      </button>
    </form>
  );
}

export function AppointmentModal() {
  const { open, service, specialist, closeModal } = useAppointment();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6">
      <button type="button" className="fixed inset-0 bg-[#0A1F4D]/70 backdrop-blur-md" aria-label="Cerrar modal" onClick={closeModal} />
      <div className="relative z-10 my-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-white/80 bg-white shadow-2xl">
        <button
          type="button"
          onClick={closeModal}
          className="absolute top-4 right-4 z-20 flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          aria-label="Cerrar modal"
        >
          <X className="size-5" />
        </button>
        <div className="grid min-h-[460px] grid-cols-1 md:grid-cols-12">
          <div className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-br from-[#033CA0] via-[#0A2A6B] to-[#0F7A33] p-6 text-white sm:p-8 md:col-span-5">
            <p className="text-xs tracking-wider text-sky-200 uppercase">Ávila GPS</p>
            <h2 className="mt-2 text-2xl font-light">Solicitud de Atención Médica</h2>
            <p className="mt-3 text-xs font-light text-sky-100">
              Completa los datos y enviaremos tu solicitud por WhatsApp al equipo de coordinación.
            </p>
          </div>
          <div className="flex flex-col justify-center bg-slate-50/50 p-6 sm:p-8 md:col-span-7">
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
