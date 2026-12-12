"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Receipt } from "lucide-react";
import { documentTypeIcon } from "@/components/document-type-icon";
import { portalDocumentUrl, PortalDocumentView } from "@/components/portal-document-view";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export type PortalDocumentListItem = {
  id: string;
  label: string;
  documentType: string;
  pageIndex: number | null;
  uploaded: boolean;
};

export type PortalDocumentGroup = {
  key: string;
  title: string;
  docs: PortalDocumentListItem[];
};

export function PortalDocumentList({ groups }: { groups: PortalDocumentGroup[] }) {
  const [open, setOpen] = useState<{ groupKey: string; index: number } | null>(null);
  const group = open ? groups.find((item) => item.key === open.groupKey) : undefined;
  const docs = group?.docs ?? [];
  const index = open && docs.length > 0 ? Math.min(open.index, docs.length - 1) : 0;
  const current = docs[index];

  const go = (delta: number) => {
    if (!open || docs.length < 2) return;
    setOpen({ groupKey: open.groupKey, index: (index + delta + docs.length) % docs.length });
  };

  useEffect(() => {
    if (!open || docs.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        setOpen((value) => (value ? { ...value, index: (value.index + 1) % docs.length } : value));
      }
      if (event.key === "ArrowLeft") {
        setOpen((value) =>
          value ? { ...value, index: (value.index - 1 + docs.length) % docs.length } : value,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, docs.length]);

  return (
    <div className="space-y-3">
      {groups.map((item, groupIndex) => (
        <details
          key={item.key}
          open={groupIndex === 0}
          className="group/doc overflow-hidden rounded-2xl border border-border bg-background/40"
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none select-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-info">
              <Receipt className="size-[18px]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{item.title}</span>
              <span className="block text-xs text-muted-foreground">
                {item.docs.length} {item.docs.length === 1 ? "documento" : "documentos"}
              </span>
            </span>
            <ChevronDown
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open/doc:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {item.docs.map((doc, docIndex) => {
              const Icon = documentTypeIcon(doc.documentType);
              return (
                <li key={doc.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{doc.label}</p>
                    {doc.pageIndex != null ? (
                      <p className="text-xs text-muted-foreground">Página {doc.pageIndex}</p>
                    ) : null}
                  </div>
                  {doc.uploaded ? (
                    <button
                      type="button"
                      onClick={() => setOpen({ groupKey: item.key, index: docIndex })}
                      className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Ver
                      <span className="sr-only">: {doc.label}</span>
                    </button>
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

      <Sheet
        open={open != null}
        onOpenChange={(next) => {
          if (!next) setOpen(null);
        }}
      >
        <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          <SheetHeader className="gap-1 border-b border-border p-5 pr-16">
            <SheetTitle className="text-lg font-medium">{current?.label ?? "Documento"}</SheetTitle>
            <SheetDescription>
              {[group?.title, docs.length > 1 ? `${index + 1} de ${docs.length}` : null].filter(Boolean).join(" · ")}
            </SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col bg-muted/40 p-3 sm:p-5">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-muted">
              {current ? <PortalDocumentView key={current.id} doc={current} /> : null}
            </div>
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
                {docs.length === 0 ? "0 / 0" : `${index + 1} / ${docs.length}`}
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
                href={portalDocumentUrl(current.id)}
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
    </div>
  );
}
