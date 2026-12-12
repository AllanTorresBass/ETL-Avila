"use client";

import { useState } from "react";
import { FileX2 } from "lucide-react";
import { DocumentPreview } from "@/components/document-preview";

export function portalDocumentUrl(id: string) {
  return `/api/portal/documento/${id}`;
}

export function PortalDocumentView({
  doc,
}: {
  doc: { id: string; label: string; uploaded: boolean };
}) {
  const [asFrame, setAsFrame] = useState(false);

  if (!doc.uploaded) {
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div className="max-w-xs space-y-2">
          <FileX2 className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">Documento no disponible</p>
          <p className="text-sm text-muted-foreground text-pretty">
            La clínica aún no ha cargado este archivo. Vuelve a revisar más tarde.
          </p>
        </div>
      </div>
    );
  }

  if (asFrame) {
    return (
      <iframe src={portalDocumentUrl(doc.id)} title={doc.label} className="size-full border-0 bg-background" />
    );
  }

  return (
    <DocumentPreview
      src={portalDocumentUrl(doc.id)}
      alt={`Vista previa: ${doc.label}`}
      fill
      onError={() => setAsFrame(true)}
    />
  );
}
