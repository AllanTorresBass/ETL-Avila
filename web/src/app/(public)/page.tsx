import type { Metadata } from "next";
import { HomePage } from "@/components/public/home-page";

export const metadata: Metadata = {
  title: "ÁVILA GPS - Gestión Profesional de Salud | Atención Médica Integral",
  description:
    "Ávila GPS ofrece atención médica integral, telemedicina 24/7, consultas en el hogar, laboratorio a domicilio y cirugías electivas.",
};

export const dynamic = "force-dynamic";

export default function PublicHomePage() {
  return <HomePage />;
}
