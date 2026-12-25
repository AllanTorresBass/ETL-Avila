import type { Metadata } from "next";
import { ContenidoEditor } from "@/components/contenido-editor";
import { ContenidoNav } from "@/components/contenido-nav";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getDraftPublicSite } from "@/lib/public-site-data";

export const metadata: Metadata = { title: "Servicios del sitio · Ávila GPS" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[] }>;
}) {
  await requirePermission("contenido.manage");
  const sp = await searchParams;
  const draft = await getDraftPublicSite();
  return (
    <div className="space-y-6">
      <PageHeader title="Servicios" description="Filas del portafolio. Las fotos se conservan y no se cambian aquí." />
      <ContenidoNav current="/contenido/servicios" />
      {first(sp.ok) === "guardado" ? <p className="text-sm text-brand">Borrador guardado. El sitio público no cambió.</p> : null}
      {first(sp.error) ? <p className="text-sm text-danger">{first(sp.error) === "datos" ? "No se pudo leer el borrador." : first(sp.error)}</p> : null}
      {draft.serviceRows.length === 0 ? (
        <EmptyState title="No hay servicios en el borrador" hint="El portafolio público queda vacío hasta que haya filas." />
      ) : null}
      <ContenidoEditor section="servicios" initial={draft} />
    </div>
  );
}
