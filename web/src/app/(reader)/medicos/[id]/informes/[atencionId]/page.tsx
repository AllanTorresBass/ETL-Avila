import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DocumentPreview } from "@/components/document-preview";
import { PageHeader } from "@/components/page-header";
import { DEFAULT_PAGE_SIZE, parsePage } from "@/components/pagination";
import { UploadStatusBadge } from "@/components/upload-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { requirePermission } from "@/lib/auth";
import { formatDate, formatInvoiceNumber } from "@/lib/format";
import { getMedicoInforme, getMedicoPageTitle } from "@/lib/medico-data";

export const dynamic = "force-dynamic";

const n = (v: number) => v.toLocaleString("es-VE");

function doctorName(title: string | null, fullName: string) {
  return `${title === "dra" ? "Dra." : "Dr."} ${fullName}`;
}

function informePath(medicoId: string, atencionId: string, hoja = 1) {
  const path = `/medicos/${medicoId}/informes/${atencionId}`;
  return hoja > 1 ? `${path}?hoja=${hoja}` : path;
}

function listHref(medicoId: string, rank: number) {
  const page = Math.max(1, Math.ceil(rank / DEFAULT_PAGE_SIZE));
  return page > 1 ? `/medicos/${medicoId}?informes=${page}#informes` : `/medicos/${medicoId}#informes`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; atencionId: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const title = await getMedicoPageTitle(id);
  return { title: title ? `Informe · ${title} · Ávila GPS` : "Informe · Médicos · Ávila GPS" };
}

export default async function MedicoInformePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; atencionId: string }>;
  searchParams: Promise<{ hoja?: string }>;
}) {
  await requirePermission("medicos.read");
  const { id, atencionId } = await params;
  const sp = await searchParams;
  const result = await getMedicoInforme(id, atencionId, parsePage(sp.hoja));
  if (result.status === "missing") notFound();
  if (result.status === "merged") redirect(informePath(result.canonicalId, atencionId, parsePage(sp.hoja)));

  const { informe } = result;
  const name = doctorName(informe.title, informe.full_name);
  const dateLabel = informe.atencion.encounter_date ? formatDate(informe.atencion.encounter_date) : "Sin fecha";
  const pages = informe.document_ids.length;
  const preview = informe.preview;
  const canPreview =
    preview?.upload_status === "uploaded" && Boolean(preview.blob_url || preview.blob_pathname);
  const pill = "rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-brand";

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { href: "/inicio", label: "Inicio" },
          { href: "/medicos", label: "Médicos" },
          { href: listHref(id, informe.rank), label: name },
          { label: dateLabel },
        ]}
      />
      <PageHeader
        eyebrow="Informe médico"
        title={dateLabel}
        description={`${name} · ${n(informe.rank)} de ${n(informe.total)}`}
        help="este es un informe de este médico. Anterior y Siguiente recorren sus informes, del más reciente al más antiguo. Las hojas son las páginas de este informe. Volver al médico abre la página de la lista donde está este informe."
      />

      <div className="flex flex-wrap gap-2">
        {informe.prev_id ? (
          <Link href={informePath(id, informe.prev_id)} className={pill}>
            ← Anterior
          </Link>
        ) : null}
        {informe.next_id ? (
          <Link href={informePath(id, informe.next_id)} className={pill}>
            Siguiente →
          </Link>
        ) : null}
        {pages > 1 && informe.hoja > 1 ? (
          <Link href={informePath(id, atencionId, informe.hoja - 1)} className={pill}>
            ← Hoja {informe.hoja - 1}
          </Link>
        ) : null}
        {pages > 1 && informe.hoja < pages ? (
          <Link href={informePath(id, atencionId, informe.hoja + 1)} className={pill}>
            Hoja {informe.hoja + 1} →
          </Link>
        ) : null}
        {preview ? (
          <Link href={`/documentos/${preview.id}`} className={pill}>
            Ver en documentos
          </Link>
        ) : null}
        {informe.atencion.person_id ? (
          <Link href={`/personas/${informe.atencion.person_id}`} className={pill}>
            {informe.atencion.person_name || "Paciente"}
          </Link>
        ) : null}
        {informe.atencion.invoice_id ? (
          <Link href={`/facturas/${informe.atencion.invoice_id}`} className={pill}>
            {formatInvoiceNumber(informe.atencion.invoice_number)}
          </Link>
        ) : null}
      </div>

      <Card className="overflow-hidden rounded-3xl border-border shadow-sm">
        <CardContent className="p-0">
          {canPreview && preview ? (
            <DocumentPreview src={`/api/blob/${preview.id}`} alt={`Informe ${dateLabel}`} />
          ) : (
            <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center text-sm text-muted-foreground">
              <p>Vista no disponible</p>
              {preview ? <UploadStatusBadge status={preview.upload_status} /> : null}
              {preview?.upload_status === "failed" ? (
                <p className="text-xs">
                  Reintenta la carga con el script de upload.
                  {preview.upload_error ? ` ${preview.upload_error.split("\n")[0]?.slice(0, 120) ?? ""}` : ""}
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {informe.atencion.diagnosis_text ? (
        <p className="text-sm text-muted-foreground">{informe.atencion.diagnosis_text}</p>
      ) : null}
      {pages > 1 ? (
        <p className="text-xs tabular-nums text-muted-foreground">
          Hoja {n(informe.hoja)} de {n(pages)}
          {preview?.page_index != null ? ` · página ${n(preview.page_index)} del archivo` : ""}
        </p>
      ) : null}
    </div>
  );
}
