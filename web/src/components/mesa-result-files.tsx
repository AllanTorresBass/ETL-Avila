"use client";

import { useState } from "react";
import { PreviewDialog, type PreviewItem } from "@/components/preview-dialog";
import type { ResultadoArchivo } from "@/lib/estudio-desk-data";

export interface MesaResultFilesProps {
  files: ResultadoArchivo[];
  citaId?: string;
  canReplace?: boolean;
  replaceAction?: (formData: FormData) => Promise<void>;
}

function isImage(contentType: string): boolean {
  return contentType.startsWith("image/");
}

export function MesaResultFiles({ files, citaId, canReplace = false, replaceAction }: MesaResultFilesProps) {
  const [index, setIndex] = useState<number | null>(null);
  const previews: PreviewItem[] = files.map((file) => ({
    id: file.id,
    title: file.original_name || (isImage(file.content_type) ? "Imagen" : "PDF"),
    meta: file.content_type,
    canPreview: isImage(file.content_type),
    openHref: `/api/estudio-resultado/${file.id}`,
    openLabel: "Abrir archivo",
    emptyTitle: "Vista previa no disponible",
    emptyHint: "Abre el PDF en una pestaña nueva.",
  }));

  if (files.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay archivo de resultado.</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {files.map((file, fileIndex) => (
          <li key={file.id} className="rounded-2xl border border-border bg-card p-4 text-sm shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{file.original_name || (isImage(file.content_type) ? "Imagen" : "PDF")}</p>
              <div className="flex flex-wrap gap-2">
                {isImage(file.content_type) ? (
                  <button
                    type="button"
                    onClick={() => setIndex(fileIndex)}
                    className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand"
                  >
                    Ver
                  </button>
                ) : null}
                <a
                  href={`/api/estudio-resultado/${file.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand"
                >
                  Abrir
                </a>
              </div>
            </div>
            {canReplace && replaceAction && citaId ? (
              <form action={replaceAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="cita_id" value={citaId} />
                <input type="hidden" name="file_id" value={file.id} />
                <label className="text-xs font-medium text-muted-foreground">
                  Reemplazar
                  <input
                    type="file"
                    name="archivo"
                    required
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="mt-1 block w-full text-xs"
                  />
                </label>
                <button type="submit" className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand">
                  Guardar archivo
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      <PreviewDialog
        items={previews}
        index={index}
        onIndex={setIndex}
        onClose={() => setIndex(null)}
        documentSrcPrefix="/api/estudio-resultado"
      />
    </>
  );
}
