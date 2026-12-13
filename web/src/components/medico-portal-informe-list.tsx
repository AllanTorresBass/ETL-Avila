"use client";

import { useMemo, useState } from "react";
import { AtencionList } from "@/components/atencion-list";
import { PreviewDialog, type PreviewItem } from "@/components/preview-dialog";
import { formatDate } from "@/lib/format-shared";
import type { AtencionRow } from "@/lib/atencion-types";

/** Doctor portal: only their informes, preview via /api/medico/documento (no staff links). */
export function MedicoPortalInformeList({ rows }: { rows: AtencionRow[] }) {
  const [index, setIndex] = useState<number | null>(null);

  const { items, informeAt } = useMemo(() => {
    const next: PreviewItem[] = [];
    const at = new Map<string, number>();
    for (const row of rows) {
      const date = row.encounter_date ? formatDate(row.encounter_date) : "Sin fecha";
      const meta = [row.person_name, row.especialidad].filter(Boolean).join(" · ");
      at.set(row.id, next.length);
      next.push({
        id: row.primary_document_id,
        title: date,
        meta: meta || undefined,
        canPreview: row.upload_status === "uploaded" && Boolean(row.has_blob),
        openHref: row.primary_document_id ? `/api/medico/documento/${row.primary_document_id}` : undefined,
        openLabel: "Abrir documento",
        emptyTitle: "Vista no disponible",
        emptyHint: "La página de este informe no está cargada.",
      });
    }
    return { items: next, informeAt: at };
  }, [rows]);

  return (
    <>
      <AtencionList
        rows={rows}
        hide={["medico", "persona", "factura"]}
        documentLabel="Ver informe"
        onDocument={(row) => setIndex(informeAt.get(row.id) ?? 0)}
        emptyTitle="Sin informes"
        emptyHint="Todavía no hay informes firmados vinculados a tu perfil."
      />
      <PreviewDialog
        items={items}
        index={index}
        onIndex={setIndex}
        onClose={() => setIndex(null)}
        documentSrcPrefix="/api/medico/documento"
      />
    </>
  );
}
