import type { Metadata } from "next";
import { DoctorDirectory } from "@/components/public/doctor-directory";
import { PageBanner } from "@/components/public/page-banner";
import { visibleRows } from "@/lib/public-site";
import { getPublishedPublicSite } from "@/lib/public-site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getPublishedPublicSite();
  return {
    title: "Equipo Médico · Ávila GPS",
    description: `Directorio de ${visibleRows(site.doctors).length} especialistas de Ávila GPS.`,
  };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const site = await getPublishedPublicSite();
  const sp = await searchParams;
  return (
    <div>
      <PageBanner title={site.copy.equipoBannerTitle} subtitle={site.copy.equipoBannerSubtitle} />
      <DoctorDirectory initialCategory={sp.category} />
    </div>
  );
}
