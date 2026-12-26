"use client";

import { useState } from "react";
import { FileImage, FileText } from "lucide-react";
import { PreviewDialog, type PreviewItem } from "@/components/preview-dialog";
import { ResultadoUploadForm } from "@/components/resultado-upload-form";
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

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function fileTitle(file: ResultadoArchivo): string {
  return file.original_name || (isImage(file.content_type) ? "Imagen" : "PDF");
}

function shortDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return "";
  const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const month = months[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : "";
}

export function MesaResultFiles({ files, citaId, canReplace = false, replaceAction }: MesaResultFilesProps) {
  const [index, setIndex] = useState<number | null>(null);
  const previews: PreviewItem[] = files.map((file) => ({
    id: file.id,
    title: fileTitle(file),
    meta: file.content_type,
    canPreview: isImage(file.content_type),
    openHref: `/api/estudio-resultado/${file.id}`,
    openLabel: "Abrir archivo",
    emptyTitle: "Vista previa no disponible",
    emptyHint: "Abre el PDF en una pestaña nueva.",
  }));

  if (files.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-6 text-center">
        <p className="text-sm font-medium text-foreground">Todavía no hay archivo de resultado</p>
        <p className="mt-1 text-xs text-muted-foreground">Cuando lo guardes, también aparecerá en la ficha de la persona.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {files.map((file, fileIndex) => {
          const Icon = isImage(file.content_type) ? FileImage : FileText;
          return (
            <li key={file.id} className="rounded-2xl border border-border bg-muted/20 p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{fileTitle(file)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {isImage(file.content_type) ? "Imagen" : "PDF"} · {formatBytes(file.byte_size)}
                      {shortDate(file.created_at) ? ` · ${shortDate(file.created_at)}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isImage(file.content_type) ? (
                    <button
                      type="button"
                      onClick={() => setIndex(fileIndex)}
                      className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-medium text-brand hover:bg-secondary"
                    >
                      Ver
                    </button>
                  ) : null}
                  <a
                    href={`/api/estudio-resultado/${file.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-medium text-brand hover:bg-secondary"
                  >
                    Abrir
                  </a>
                  <a
                    href={`/api/estudio-resultado/${file.id}?download=1`}
                    download={fileTitle(file)}
                    className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-medium text-brand hover:bg-secondary"
                  >
                    Descargar
                  </a>
                </div>
              </div>
              {canReplace && replaceAction && citaId ? (
                <details className="mt-3 rounded-2xl border border-border bg-card px-4 py-3 [&:not([open])>:not(summary)]:hidden">
                  <summary className="flex min-h-10 cursor-pointer list-none items-center text-xs font-medium text-foreground [&::-webkit-details-marker]:hidden">
                    Reemplazar este archivo
                  </summary>
                  <div className="mt-3">
                    <ResultadoUploadForm
                      citaId={citaId}
                      fileId={file.id}
                      action={replaceAction}
                      submitLabel="Guardar archivo"
                      compact
                      emphasis="secondary"
                    />
                  </div>
                </details>
              ) : null}
            </li>
          );
        })}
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
