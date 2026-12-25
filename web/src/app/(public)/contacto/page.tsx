import type { Metadata } from "next";
import { ContactForm } from "@/components/public/contact-form";
import { PageBanner } from "@/components/public/page-banner";
import { getPublishedPublicSite } from "@/lib/public-site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getPublishedPublicSite();
  return {
    title: "Contacto · Ávila GPS",
    description: site.copy.contactoBannerSubtitle,
  };
}

export default async function Page() {
  const site = await getPublishedPublicSite();
  return (
    <div>
      <PageBanner title={site.copy.contactoBannerTitle} subtitle={site.copy.contactoBannerSubtitle} />
      <ContactForm />
    </div>
  );
}
