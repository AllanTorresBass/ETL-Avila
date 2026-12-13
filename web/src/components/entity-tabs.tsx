"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type EntityTabPanel = {
  id: string;
  label: string;
  count?: string;
  title: string;
  description?: string;
  body: React.ReactNode;
};

function readHashTab(validIds: Set<string>): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.replace(/^#/, "");
  // Legacy deep links used section ids like "titulares" / "beneficiarios" / "expediente".
  const mapped =
    raw === "titulares" || raw === "beneficiarios"
      ? "red"
      : raw === "expediente"
        ? "facturas"
        : raw;
  return validIds.has(mapped) ? mapped : null;
}

/** URL-aware tab switcher for entity dossiers (persona, médico, etc.). Syncs `?tab=` and honors legacy `#hash`. */
export function EntityTabs({
  panels,
  defaultValue,
  ariaLabel = "Secciones",
  paramName = "tab",
  variant = "card",
}: {
  panels: EntityTabPanel[];
  /** Server-resolved default when neither `?tab=` nor hash applies. */
  defaultValue: string;
  ariaLabel?: string;
  paramName?: string;
  /** `card` is a pill bar inside one card. `line` is a sticky underline bar; each panel draws its own sections. */
  variant?: "card" | "line";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const panelIds = panels.map((p) => p.id).join("|");
  const validIds = new Set(panelIds.split("|").filter(Boolean));

  const queryTab = searchParams.get(paramName);
  const urlTab = queryTab && validIds.has(queryTab) ? queryTab : null;
  const fallback = validIds.has(defaultValue) ? defaultValue : (panels[0]?.id ?? "facturas");

  const [value, setValue] = useState(urlTab ?? fallback);
  const [seenQuery, setSeenQuery] = useState(queryTab);
  if (queryTab !== seenQuery) {
    setSeenQuery(queryTab);
    if (urlTab) setValue(urlTab);
  }

  const pendingHash = useRef<string | null>(null);

  useEffect(() => {
    const fromHash = readHashTab(new Set(panelIds.split("|").filter(Boolean)));
    if (!fromHash) return;
    pendingHash.current = fromHash;
    const next = new URLSearchParams(searchParams.toString());
    if (next.get(paramName) === fromHash) return;
    next.set(paramName, fromHash);
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    });
    // Mount-only: honor legacy #hash deep links once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = pendingHash.current;
    if (!id || id !== value) return;
    pendingHash.current = null;
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [value]);

  const onValueChange = useCallback(
    (nextId: string) => {
      setValue(nextId);
      const next = new URLSearchParams(searchParams.toString());
      next.set(paramName, nextId);
      startTransition(() => {
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      });
    },
    [paramName, pathname, router, searchParams, startTransition],
  );

  if (panels.length === 0) return null;

  const line = variant === "line";

  const tabList = (
    <TabsList
      aria-label={ariaLabel}
      variant={line ? "line" : "default"}
      className={
        line
          ? "!h-auto w-max min-w-full flex-nowrap justify-start gap-0 rounded-none bg-transparent p-0"
          : "!h-auto w-full flex-wrap items-center justify-start gap-1 rounded-full border border-border bg-muted p-1"
      }
    >
      {panels.map((panel) => (
        <TabsTrigger
          key={panel.id}
          value={panel.id}
          className={
            line
              ? "group/tab h-11 flex-none rounded-none border-transparent bg-transparent px-3 shadow-none after:!bottom-0 after:h-0.5 after:rounded-full after:bg-primary data-active:bg-transparent data-active:shadow-none sm:px-4 dark:data-active:border-transparent dark:data-active:bg-transparent"
              : "h-auto min-h-9 flex-1 rounded-full px-3 sm:flex-none"
          }
        >
          {panel.label}
          {panel.count != null ? (
            <span
              className={cn(
                "tabular-nums",
                line
                  ? "rounded-full bg-muted px-1.5 text-[11px] leading-5 font-medium text-muted-foreground group-data-active/tab:bg-primary/15 group-data-active/tab:text-primary"
                  : "text-xs text-muted-foreground",
              )}
            >
              {panel.count}
            </span>
          ) : null}
        </TabsTrigger>
      ))}
    </TabsList>
  );

  const panelsView = panels.map((panel) => (
    <TabsContent key={panel.id} value={panel.id} className={cn("outline-none", line ? "mt-0" : "mt-5")}>
      {line ? null : (
        <>
          <h2 className="text-lg font-semibold text-foreground">{panel.title}</h2>
          {panel.description ? (
            <p className="mt-0.5 mb-4 text-sm text-muted-foreground">{panel.description}</p>
          ) : (
            <div className="mb-4" />
          )}
        </>
      )}
      {panel.body}
    </TabsContent>
  ));

  if (line) {
    return (
      <Tabs value={value} onValueChange={onValueChange} className="gap-6">
        <div className="sticky top-16 z-30 -mx-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="no-scrollbar overflow-x-auto">{tabList}</div>
        </div>
        {panelsView}
      </Tabs>
    );
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <Tabs value={value} onValueChange={onValueChange}>
        {tabList}
        {panelsView}
      </Tabs>
    </section>
  );
}
