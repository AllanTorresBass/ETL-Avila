import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getClientPortal } from "@/lib/client-portal-data";
import { getCurrentClient } from "@/lib/client-session";
import { PortalSections } from "@/components/portal-sections";

export const metadata: Metadata = {
  title: "Mi información · Mi portal · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ClientPortalPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/portal/entrar");

  const portal = await getClientPortal(client.personId);
  if (!portal) redirect("/portal/entrar");

  return <PortalSections portal={portal} />;
}
