import type { Metadata } from "next";
import { ContactForm } from "@/components/public/contact-form";
import { PageBanner } from "@/components/public/page-banner";

export const metadata: Metadata = {
  title: "Contacto · Ávila GPS",
  description: "Escríbenos, llámanos o visítanos en C.C. Las Acacias, Valera.",
};

export default function Page() {
  return (
    <div>
      <PageBanner
        title="Estamos a tu disposición en Valera y en todo el país"
        subtitle="Escríbenos, llámanos o visítanos en nuestra sede en C.C. Las Acacias. Tu salud no puede esperar."
      />
      <ContactForm />
    </div>
  );
}
