import type { Metadata } from "next";
import { DoctorDirectory } from "@/components/public/doctor-directory";
import { PageBanner } from "@/components/public/page-banner";

export const metadata: Metadata = {
  title: "Equipo Médico · Ávila GPS",
  description: "Directorio de 48 especialistas de Ávila GPS.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div>
      <PageBanner
        title="Especialistas en cada área de la salud"
        subtitle="Conoce a nuestros médicos altamente cualificados dedicados a cuidar tu salud con calidez humana y rigor profesional."
      />
      <DoctorDirectory initialCategory={sp.category} />
    </div>
  );
}
