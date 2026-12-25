import type { Metadata } from "next";
import { NosotrosPage } from "@/components/public/nosotros-page";
import { getPublishedPublicSite } from "@/lib/public-site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getPublishedPublicSite();
  return {
    title: "Nosotros · Ávila GPS",
    description: site.copy.nosotrosBannerSubtitle,
  };
}

export default function Page() {
  return <NosotrosPage />;
}
