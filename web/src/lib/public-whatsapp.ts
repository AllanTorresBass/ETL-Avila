import { WA_URL } from "@/lib/public-content";

export function whatsAppHref(message: string) {
  return `${WA_URL}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message: string) {
  return window.open(whatsAppHref(message), "_blank", "noopener,noreferrer");
}

export function appointmentMessage(input: {
  name: string;
  phone: string;
  cedula: string;
  service: string;
  specialist: string;
  modality: "home" | "clinic";
  date: string;
}) {
  const lines = [
    "🩺 *SOLICITUD DE ATENCIÓN MÉDICA - ÁVILA GPS*",
    "----------------------------------------",
    `👤 *Paciente:* ${input.name || "No indicado"}`,
    `📞 *Teléfono:* ${input.phone || "No indicado"}`,
  ];
  if (input.cedula.trim()) lines.push(`🪪 *Cédula:* ${input.cedula.trim()}`);
  lines.push(`🏥 *Servicio:* ${input.service}`);
  if (input.specialist.trim()) lines.push(`👨‍⚕️ *Especialista:* ${input.specialist.trim()}`);
  lines.push(
    `📍 *Modalidad:* ${input.modality === "home" ? "Atención en el Hogar" : "Consulta en nuestras instalaciones"}`,
  );
  if (input.date.trim()) lines.push(`📅 *Fecha sugerida:* ${input.date.trim()}`);
  lines.push("----------------------------------------", "Por favor, confirmar disponibilidad y atención.");
  return lines.join("\n");
}

export function contactMessage(input: {
  name: string;
  phone: string;
  email: string;
  type: string;
  message: string;
  includeEmail: boolean;
  includeFooter: boolean;
}) {
  const lines = [
    "📩 *CONSULTA WEB - ÁVILA GPS*",
    "----------------------------------------",
    `👤 *Nombre:* ${input.name}`,
    `📞 *Teléfono:* ${input.phone}`,
  ];
  if (input.includeEmail && input.email.trim()) lines.push(`✉️ *Correo:* ${input.email.trim()}`);
  lines.push(`🏥 *Requerimiento:* ${input.type}`, `💬 *Mensaje:* ${input.message}`);
  if (input.includeFooter) {
    lines.push("----------------------------------------", "Enviado desde el formulario de contacto web.");
  }
  return lines.join("\n");
}
