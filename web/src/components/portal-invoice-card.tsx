"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, FileX2, Receipt } from "lucide-react";
import { documentTypeIcon } from "@/components/document-type-icon";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type InvoiceDoc = {
  id: string;
  type: string;
  label: string;
  uploaded: boolean;
  pageIndex: number | null;
};

const documentUrl = (id: string) => `/api/portal/documento/${id}`;

function Thumb({ doc, className }: { doc: InvoiceDoc; className: string }) {
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const Icon = documentTypeIcon(doc.type);

  // An image that fails before hydration never fires onError, so check it once on mount.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground ${className}`}>
      {doc.uploaded && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- streamed from an authenticated route, not optimizable
        <img
          ref={imageRef}
          src={documentUrl(doc.id)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover object-top"
        />
      ) : (
        <Icon className="size-4" aria-hidden="true" />
      )}
    </span>
  );
}

function Viewer({ doc }: { doc: InvoiceDoc }) {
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
    return <iframe src={documentUrl(doc.id)} title={doc.label} className="size-full border-0 bg-background" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- streamed from an authenticated route, not optimizable
    <img
      src={documentUrl(doc.id)}
      alt={`Vista previa: ${doc.label}`}
      onError={() => setAsFrame(true)}
      className="mx-auto h-full max-h-full w-auto max-w-full object-contain"
    />
  );
}

export function PortalInvoiceCard({
  title,
  meta,
  docs,
}: {
  title: string;
  meta: string;
  docs: InvoiceDoc[];
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  const firstAvailable = Math.max(
    0,
    docs.findIndex((doc) => doc.uploaded),
  );
  const current = docs[index] ?? docs[0];

  const go = (delta: number) => setIndex((value) => (value + delta + docs.length) % docs.length);

  useEffect(() => {
    if (!open || docs.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") setIndex((value) => (value + 1) % docs.length);
      if (event.key === "ArrowLeft") setIndex((value) => (value - 1 + docs.length) % docs.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, docs.length]);

  const countLabel = `${docs.length} ${docs.length === 1 ? "documento" : "documentos"}`;

  return (
    <li className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/40 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-info">
          <Receipt className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium">{title}</p>
          {meta ? <p className="text-sm text-muted-foreground">{meta}</p> : null}
        </div>
      </div>

      {docs.length > 0 ? (
        <Sheet
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setIndex(firstAvailable);
          }}
        >
          <SheetTrigger asChild>
            <button
              type="button"
              className="group/preview flex min-h-14 items-center gap-3 rounded-xl border border-border bg-muted/40 p-2 pr-3 text-left outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex shrink-0 -space-x-3" aria-hidden="true">
                {docs.slice(0, 3).map((doc) => (
                  <Thumb key={doc.id} doc={doc} className="size-11 rounded-lg ring-2 ring-card" />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-brand">Vista previa</span>
                <span className="block text-xs text-muted-foreground">{countLabel}</span>
              </span>
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover/preview:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </SheetTrigger>

          <SheetContent
            side="right"
            className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
          >
            <SheetHeader className="gap-1 border-b border-border p-5 pr-16">
              <SheetTitle className="text-lg font-medium">{title}</SheetTitle>
              <SheetDescription>{[meta, countLabel].filter(Boolean).join(" · ")}</SheetDescription>
            </SheetHeader>

            <div className="flex gap-2 overflow-x-auto border-b border-border px-5 py-3" role="group" aria-label="Documentos de la factura">
              {docs.map((doc, position) => {
                const Icon = documentTypeIcon(doc.type);
                const active = position === index;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setIndex(position)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "border-brand bg-brand/15 text-foreground"
                        : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {doc.label}
                    {doc.pageIndex != null ? <span className="text-xs opacity-70">p. {doc.pageIndex}</span> : null}
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 bg-muted/40 p-3 sm:p-5">
              {current ? <Viewer key={current.id} doc={current} /> : null}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  disabled={docs.length < 2}
                  className="grid size-11 place-items-center rounded-full border border-border outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                  <span className="sr-only">Documento anterior</span>
                </button>
                <span className="min-w-12 text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
                  {index + 1} / {docs.length}
                </span>
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={docs.length < 2}
                  className="grid size-11 place-items-center rounded-full border border-border outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                  <span className="sr-only">Documento siguiente</span>
                </button>
              </div>
              {current?.uploaded ? (
                <a
                  href={documentUrl(current.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Abrir completo
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">en una pestaña nueva</span>
                </a>
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </li>
  );
}
