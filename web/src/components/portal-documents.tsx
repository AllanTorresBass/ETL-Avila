import {
  BadgeCheck,
  ChevronDown,
  ExternalLink,
  FileText,
  FlaskConical,
  IdCard,
  Receipt,
  ScanLine,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { PortalDocument } from "@/lib/client-portal-data";
import { DOCUMENT_TYPE_LABELS } from "@/lib/db";
import { formatInvoiceNumber } from "@/lib/format";

const TYPE_ICONS: Record<string, LucideIcon> = {
  factura_fiscal: Receipt,
  informe_medico: Stethoscope,
  comprobante: BadgeCheck,
  documentos_identificacion: IdCard,
  cedula_identidad: IdCard,
  pasaporte: IdCard,
  carnet: IdCard,
  laboratorio: FlaskConical,
  imagenologia: ScanLine,
};

type Group = { key: string; title: string; docs: PortalDocument[] };

function groupByInvoice(documents: PortalDocument[]): Group[] {
  const groups = new Map<string, Group>();
  for (const doc of documents) {
    const key = doc.invoiceNumber ?? "__none__";
    const existing = groups.get(key);
    if (existing) {
      existing.docs.push(doc);
      continue;
    }
    groups.set(key, {
      key,
      title: doc.invoiceNumber ? formatInvoiceNumber(doc.invoiceNumber) : "Sin factura asociada",
      docs: [doc],
    });
  }
  return [...groups.values()];
}

export function PortalDocuments({ documents }: { documents: PortalDocument[] }) {
  const groups = groupByInvoice(documents);

  return (
    <div className="space-y-3">
      {groups.map((group, index) => (
        <details
          key={group.key}
          open={index === 0}
          className="group/doc overflow-hidden rounded-2xl border border-border bg-background/40"
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none select-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-info">
              <Receipt className="size-[18px]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{group.title}</span>
              <span className="block text-xs text-muted-foreground">
                {group.docs.length} {group.docs.length === 1 ? "documento" : "documentos"}
              </span>
            </span>
            <ChevronDown
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open/doc:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {group.docs.map((doc) => {
              const label = DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType;
              const Icon = TYPE_ICONS[doc.documentType] ?? FileText;
              return (
                <li key={doc.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{label}</p>
                    {doc.pageIndex != null ? (
                      <p className="text-xs text-muted-foreground">Página {doc.pageIndex}</p>
                    ) : null}
                  </div>
                  {doc.uploaded ? (
                    <a
                      href={`/api/portal/documento/${doc.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Ver
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">: {label}</span>
                    </a>
                  ) : (
                    <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                      No disponible
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
