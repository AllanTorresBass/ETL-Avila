import type { Metadata } from "next";
import Link from "next/link";
import { ContenidoNav } from "@/components/contenido-nav";
import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { discardContenidoDraftAction, publishContenidoAction } from "@/app/(reader)/contenido/actions";
import { requirePermission } from "@/lib/auth";
import { formatDateTime } from "@/lib/format-metrics";
import { visibleRows } from "@/lib/public-site";
import { getPublicSiteState } from "@/lib/public-site-data";

export const metadata: Metadata = {
  title: "Sitio público · Ávila GPS",
  description: "Borrador y publicación de los textos y catálogos del sitio público.",
};

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function ContenidoPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[] }>;
}) {
  await requirePermission("contenido.manage");
  const sp = await searchParams;
  const state = await getPublicSiteState();
  const ok = first(sp.ok);
  const error = first(sp.error);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sitio público"
        description="Edita el borrador, revísalo y publícalo cuando el visitante deba verlo."
        help="Guardar no cambia el sitio público. Publicar copia el borrador a lo que ven los visitantes."
      />
      <ContenidoNav current="/contenido" />
      {ok === "publicado" ? <p className="text-sm text-brand">El sitio público ya muestra este contenido.</p> : null}
      {ok === "descartado" ? <p className="text-sm text-brand">El borrador volvió a lo publicado.</p> : null}
      {ok === "guardado" ? <p className="text-sm text-brand">Borrador guardado. El sitio público no cambió.</p> : null}
      {error ? <p className="text-sm text-danger">{error === "datos" ? "No se pudo leer el borrador." : error}</p> : null}
      {state.warning ? <p className="rounded-2xl border border-border bg-card p-4 text-sm">{state.warning} Eso puede publicarse: la cifra de Nosotros no es el largo del directorio.</p> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Médicos visibles" value={String(visibleRows(state.draft.doctors).length)} hint="Borrador" />
        <KpiCard label="Aliados visibles" value={String(visibleRows(state.draft.partners).length)} hint="Borrador" />
        <KpiCard label="Estado" value={state.meta.draftDiffers ? "Borrador distinto" : "Igual a publicado"} hint="Visitantes ven solo lo publicado" />
      </div>
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <p className="text-sm text-muted-foreground">
          Último borrador: {state.meta.draftUpdatedAt ? formatDateTime(state.meta.draftUpdatedAt) : "sin cambios en Neon"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Última publicación: {state.meta.publishedAt ? formatDateTime(state.meta.publishedAt) : "aún no publicada"}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/contenido/vista-previa" className="rounded-full border border-border px-4 py-2 text-xs">
            Vista previa
          </Link>
          <form action={publishContenidoAction}>
            <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
              Publicar
            </button>
          </form>
          <form action={discardContenidoDraftAction}>
            <button type="submit" className="rounded-full border border-border px-4 py-2 text-xs">
              Descartar borrador
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
