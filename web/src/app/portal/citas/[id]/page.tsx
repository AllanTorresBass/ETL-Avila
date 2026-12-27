import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PortalCitaDetail } from "@/components/portal-cita-detail";
import { getClientCitaDetail } from "@/lib/client-portal-data";
import { getCurrentClient } from "@/lib/client-session";

export const metadata: Metadata = {
  title: "Detalle de la cita · Mi portal · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PortalCitaPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await getCurrentClient();
  if (!client) redirect("/portal/entrar");

  const { id } = await params;
  const detail = await getClientCitaDetail(client.personId, id);
  if (!detail) notFound();

  return (
    <PortalCitaDetail
      cita={detail.cita}
      kind={detail.kind}
      files={detail.files}
      care={detail.care}
      planConsult={detail.planConsult}
      orphanStudy={detail.orphanStudy}
    />
  );
}
