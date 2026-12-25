import type { Metadata } from "next";
import { ContenidoEditor } from "@/components/contenido-editor";
import { ContenidoNav } from "@/components/contenido-nav";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getDraftPublicSite } from "@/lib/public-site-data";

export const metadata: Metadata = { title: "Equipo del sitio · Ávila GPS" };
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
      <PageHeader title="Equipo médico" description="Directorio público. No es la ficha clínica de /medicos. Las fotos se conservan." />
      <ContenidoNav current="/contenido/equipo" />
      {first(sp.ok) === "guardado" ? <p className="text-sm text-brand">Borrador guardado. El sitio público no cambió.</p> : null}
      {first(sp.error) ? <p className="text-sm text-danger">{first(sp.error) === "datos" ? "No se pudo leer el borrador." : first(sp.error)}</p> : null}
      {draft.doctors.length === 0 ? (
        <EmptyState title="No hay médicos en el borrador" hint="Añade al menos un nombre antes de publicar el directorio." />
      ) : null}
      <ContenidoEditor section="equipo" initial={draft} />
    </div>
  );
}
