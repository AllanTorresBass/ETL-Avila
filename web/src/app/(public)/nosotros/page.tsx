import type { Metadata } from "next";
import { NosotrosPage } from "@/components/public/nosotros-page";

export const metadata: Metadata = {
  title: "Nosotros · Ávila GPS",
  description: "Gestión Profesional de Salud Ávila C.A. Atención médica integral en Valera y todo el país.",
};

export default function Page() {
  return <NosotrosPage />;
}
