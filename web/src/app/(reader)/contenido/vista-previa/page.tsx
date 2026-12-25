import type { Metadata } from "next";
import { ContenidoNav } from "@/components/contenido-nav";
import { AppointmentModal } from "@/components/public/appointment-modal";
import { AppointmentProvider } from "@/components/public/appointment-provider";
import { ContactForm } from "@/components/public/contact-form";
import { DoctorDirectory } from "@/components/public/doctor-directory";
import { HomePage } from "@/components/public/home-page";
import { NosotrosPage } from "@/components/public/nosotros-page";
import { PageBanner } from "@/components/public/page-banner";
import { ServiciosPage } from "@/components/public/servicios-page";
import { PublicSiteFooter } from "@/components/public/site-footer";
import { PublicSiteHeader } from "@/components/public/site-header";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getDraftPublicSite } from "@/lib/public-site-data";
import "../../../public.css";

export const metadata: Metadata = { title: "Vista previa del sitio · Ávila GPS" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  await requirePermission("contenido.manage");
  const sp = await searchParams;
  const pagina = first(sp.pagina) || "inicio";
  const draft = await getDraftPublicSite();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vista previa"
        description="Esto muestra el borrador. El visitante sigue viendo lo publicado."
      />
      <ContenidoNav current="/contenido/vista-previa" />
      <div className="flex flex-wrap gap-2">
        {[
          ["inicio", "Inicio"],
          ["nosotros", "Nosotros"],
          ["servicios", "Servicios"],
          ["equipo", "Equipo"],
          ["contacto", "Contacto"],
        ].map(([key, label]) => (
          <a
            key={key}
            href={`/contenido/vista-previa?pagina=${key}`}
            className={`rounded-full px-3 py-1.5 text-xs ${pagina === key ? "bg-brand text-white" : "border border-border"}`}
          >
            {label}
          </a>
        ))}
      </div>
      <div className="overflow-hidden rounded-3xl border border-border">
        <AppointmentProvider site={draft}>
          <div className="public-site relative flex min-h-screen flex-col">
            <PublicSiteHeader />
            <main className="flex-grow">
              {pagina === "nosotros" ? <NosotrosPage /> : null}
              {pagina === "servicios" ? <ServiciosPage /> : null}
              {pagina === "equipo" ? (
                <div>
                  <PageBanner title={draft.copy.equipoBannerTitle} subtitle={draft.copy.equipoBannerSubtitle} />
                  <DoctorDirectory />
                </div>
              ) : null}
              {pagina === "contacto" ? (
                <div>
                  <PageBanner title={draft.copy.contactoBannerTitle} subtitle={draft.copy.contactoBannerSubtitle} />
                  <ContactForm />
                </div>
              ) : null}
              {pagina === "inicio" || !["nosotros", "servicios", "equipo", "contacto"].includes(pagina) ? <HomePage /> : null}
            </main>
            <PublicSiteFooter />
            <AppointmentModal />
          </div>
        </AppointmentProvider>
      </div>
    </div>
  );
}
