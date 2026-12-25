import type { Metadata } from "next";
import { ServiciosPage } from "@/components/public/servicios-page";

export const metadata: Metadata = {
  title: "Servicios · Ávila GPS",
  description: "Portafolio médico integral: cardiología, radiología, laboratorio, telemedicina 24/7 y atención en el hogar.",
};

export default function Page() {
  return <ServiciosPage />;
}
