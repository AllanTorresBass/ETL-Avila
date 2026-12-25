import type { Metadata } from "next";
import { ContenidoEditor } from "@/components/contenido-editor";
import { ContenidoNav } from "@/components/contenido-nav";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getDraftPublicSite } from "@/lib/public-site-data";

export const metadata: Metadata = { title: "Aliados del sitio · Ávila GPS" };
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
      <PageHeader title="Aliados" description="Aseguradoras y empresas del carrusel y de las listas públicas." />
      <ContenidoNav current="/contenido/aliados" />
      {first(sp.ok) === "guardado" ? <p className="text-sm text-brand">Borrador guardado. El sitio público no cambió.</p> : null}
      {first(sp.error) ? <p className="text-sm text-danger">{first(sp.error) === "datos" ? "No se pudo leer el borrador." : first(sp.error)}</p> : null}
      {draft.partners.length === 0 ? (
        <EmptyState title="No hay aliados en el borrador" hint="Añade un nombre o publica el sitio con la lista vacía." />
      ) : null}
      <ContenidoEditor section="aliados" initial={draft} />
    </div>
  );
}
