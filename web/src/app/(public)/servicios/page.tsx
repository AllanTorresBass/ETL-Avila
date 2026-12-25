import type { Metadata } from "next";
import { ServiciosPage } from "@/components/public/servicios-page";
import { getPublishedPublicSite } from "@/lib/public-site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getPublishedPublicSite();
  return {
    title: "Servicios · Ávila GPS",
    description: site.copy.serviciosBannerSubtitle,
  };
}

export default function Page() {
  return <ServiciosPage />;
}
