import { PortalDocumentList, type PortalDocumentGroup } from "@/components/portal-document-list";
import type { PortalDocument } from "@/lib/client-portal-data";
import { DOCUMENT_TYPE_LABELS } from "@/lib/db";
import { formatInvoiceNumber } from "@/lib/format";

function groupByInvoice(documents: PortalDocument[]): PortalDocumentGroup[] {
  const groups = new Map<string, PortalDocumentGroup>();
  for (const doc of documents) {
    const key = doc.invoiceNumber ?? "__none__";
    const item = {
      id: doc.id,
      label: DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType,
      documentType: doc.documentType,
      pageIndex: doc.pageIndex,
      uploaded: doc.uploaded,
    };
    const existing = groups.get(key);
    if (existing) {
      existing.docs.push(item);
      continue;
    }
    groups.set(key, {
      key,
      title: doc.invoiceNumber ? formatInvoiceNumber(doc.invoiceNumber) : "Sin factura asociada",
      docs: [item],
    });
  }
  return [...groups.values()];
}

export function PortalDocuments({ documents }: { documents: PortalDocument[] }) {
  return <PortalDocumentList groups={groupByInvoice(documents)} />;
}
