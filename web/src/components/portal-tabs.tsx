"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Receipt,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type PortalTabId = "citas" | "facturas" | "documentos" | "estudios" | "autorizaciones" | "familia";

const PORTAL_TAB_EVENT = "portal:tab";

const TAB_ICONS: Record<PortalTabId, LucideIcon> = {
  citas: CalendarDays,
  facturas: Receipt,
  documentos: FileText,
  estudios: FlaskConical,
  autorizaciones: ClipboardCheck,
  familia: UsersRound,
};

const DESKTOP_COLUMNS: Record<number, string> = {
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
};

export type PortalTabItem = {
  id: PortalTabId;
  label: string;
  count: number;
  hint?: string;
  panel: React.ReactNode;
};

export function PortalTabs({ items, defaultTab }: { items: PortalTabItem[]; defaultTab: PortalTabId }) {
  const [value, setValue] = useState<string>(defaultTab);
  const panelRef = useRef<HTMLDivElement>(null);
  const idsKey = items.map((item) => item.id).join(",");

  const select = useCallback((next: string) => {
    setValue(next);
    window.history.replaceState(null, "", `#${next}`);
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const top = panel.getBoundingClientRect().top;
      if (top > window.innerHeight * 0.5 || top < 0) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        panel.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    });
  }, []);

  useEffect(() => {
    const ids = idsKey.split(",");
    const fromHash = window.location.hash.slice(1);
    if (ids.includes(fromHash)) setValue(fromHash);

    const onTab = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (ids.includes(id)) select(id);
    };
    window.addEventListener(PORTAL_TAB_EVENT, onTab);
    return () => window.removeEventListener(PORTAL_TAB_EVENT, onTab);
  }, [idsKey, select]);

  return (
    <TabsPrimitive.Root value={value} onValueChange={select} className="space-y-4">
      <TabsPrimitive.List
        aria-label="Secciones de tu portal"
        className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${DESKTOP_COLUMNS[items.length] ?? "lg:grid-cols-6"} [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1`}
      >
        {items.map((item, index) => {
          const Icon = TAB_ICONS[item.id];
          return (
            <TabsPrimitive.Trigger
              key={item.id}
              value={item.id}
              style={{ "--i": index + 2 } as React.CSSProperties}
              className="rise-in group flex min-h-28 flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 text-left outline-none transition-[background-color,border-color,transform] duration-200 hover:border-ring/50 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] data-[state=active]:border-primary data-[state=active]:bg-primary/10"
            >
              <span className="flex w-full items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl bg-muted text-info transition-colors group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <span
                  className={`text-2xl leading-none font-semibold tabular-nums ${item.count === 0 ? "text-muted-foreground" : "text-foreground"}`}
                >
                  {item.count}
                </span>
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-medium text-foreground">{item.label}</span>
                {item.hint ? <span className="text-xs text-muted-foreground">{item.hint}</span> : null}
              </span>
            </TabsPrimitive.Trigger>
          );
        })}
      </TabsPrimitive.List>

      <div ref={panelRef} className="scroll-mt-4">
        {items.map((item) => (
          <TabsPrimitive.Content
            key={item.id}
            value={item.id}
            className="rise-in rounded-3xl border border-border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
          >
            {item.panel}
          </TabsPrimitive.Content>
        ))}
      </div>
    </TabsPrimitive.Root>
  );
}

export function GoToTab({
  tab,
  className,
  children,
}: {
  tab: PortalTabId;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(PORTAL_TAB_EVENT, { detail: tab }))}
    >
      {children}
    </button>
  );
}
