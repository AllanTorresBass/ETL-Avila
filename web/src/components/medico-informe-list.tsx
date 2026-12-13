"use client";

import { useMemo, useState } from "react";
import { AtencionList } from "@/components/atencion-list";
import { PreviewDialog, type PreviewItem } from "@/components/preview-dialog";
import { formatDate, formatInvoiceNumber } from "@/lib/format-shared";
import type { AtencionRow } from "@/lib/atencion-types";

/** Informes of one doctor. The informe, its factura, and the identity page open in the full-screen preview. */
export function MedicoInformeList({ rows, medicoId }: { rows: AtencionRow[]; medicoId: string }) {
  const [index, setIndex] = useState<number | null>(null);

  const { items, informeAt, facturaAt, personAt } = useMemo(() => {
    const next: PreviewItem[] = [];
    const informeAt = new Map<string, number>();
    const facturaAt = new Map<string, number>();
    const personAt = new Map<string, number>();
    for (const row of rows) {
      const date = row.encounter_date ? formatDate(row.encounter_date) : "Sin fecha";
      const meta = [row.person_name, row.especialidad].filter(Boolean).join(" · ");
      informeAt.set(row.id, next.length);
      next.push({
        id: row.primary_document_id,
        title: date,
        meta: meta || undefined,
        canPreview: row.upload_status === "uploaded" && Boolean(row.has_blob),
        openHref: `/medicos/${medicoId}/informes/${row.id}`,
        openLabel: "Abrir informe",
        emptyTitle: "Vista no disponible",
        emptyHint: "La página de este informe no está cargada.",
      });
      if (row.invoice_id) {
        facturaAt.set(row.id, next.length);
        next.push({
          id: row.invoice_document_id || row.invoice_id,
          title: formatInvoiceNumber(row.invoice_number),
          meta: date,
          canPreview:
            Boolean(row.invoice_document_id) &&
            row.invoice_upload_status === "uploaded" &&
            Boolean(row.invoice_has_blob),
          openHref: `/facturas/${row.invoice_id}`,
          openLabel: "Abrir factura",
          emptyTitle: "Sin factura fiscal",
          emptyHint: "Este cobro no tiene una página de factura fiscal cargada.",
        });
      }
      if (row.person_id) {
        personAt.set(row.id, next.length);
        next.push({
          id: row.person_document_id || row.person_id,
          title: row.person_name || "Paciente",
          meta: date,
          canPreview:
            Boolean(row.person_document_id) &&
            row.person_upload_status === "uploaded" &&
            Boolean(row.person_has_blob),
          openHref: `/personas/${row.person_id}`,
          openLabel: "Abrir persona",
          emptyTitle: "Sin documento de identidad",
          emptyHint: "Ninguna factura de esta persona tiene cédula, pasaporte, carnet u otra identificación escaneada.",
        });
      }
    }
    return { items: next, informeAt, facturaAt, personAt };
  }, [medicoId, rows]);

  return (
    <>
      <AtencionList
        rows={rows}
        hide="medico"
        documentLabel="Ver informe"
        onDocument={(row) => setIndex(informeAt.get(row.id) ?? 0)}
        onInvoice={(row) => setIndex(facturaAt.get(row.id) ?? 0)}
        onPerson={(row) => setIndex(personAt.get(row.id) ?? 0)}
        emptyTitle="Sin atenciones"
        emptyHint="Este médico solo aparece mencionado, sin informe propio."
      />
      <PreviewDialog items={items} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />
    </>
  );
}
