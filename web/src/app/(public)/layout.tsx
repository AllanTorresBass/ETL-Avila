import { AppointmentModal } from "@/components/public/appointment-modal";
import { AppointmentProvider } from "@/components/public/appointment-provider";
import { HashScroll } from "@/components/public/hash-scroll";
import { PublicSiteFooter } from "@/components/public/site-footer";
import { PublicSiteHeader } from "@/components/public/site-header";
import { Splash } from "@/components/public/splash";
import { WhatsAppFab } from "@/components/public/whatsapp-fab";
import { getPublishedPublicSite } from "@/lib/public-site-data";
import "../public.css";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getPublishedPublicSite();
  return (
    <AppointmentProvider site={site}>
      <div className="public-site relative flex min-h-screen flex-col">
        <Splash />
        <HashScroll />
        <PublicSiteHeader />
        <main id="contenido" className="flex-grow">
          {children}
        </main>
        <PublicSiteFooter />
        <WhatsAppFab />
        <AppointmentModal />
      </div>
    </AppointmentProvider>
  );
}
