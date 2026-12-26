"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DestinationRow, IconTile } from "@/components/nav-destination";
import {
  activeHrefFor,
  entryIsActive,
  navFor,
  type Destination,
  type NavEntry,
  type NavMenu,
} from "@/lib/navigation";
import { hasEstudioDesk } from "@/lib/estudio-desk-access";
import type { SessionUser } from "@/lib/session-db";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "sidebar";
const listeners = new Set<() => void>();
/** In-memory fallback when localStorage is blocked; also keeps getSnapshot stable after toggle. */
let collapsedMemory: boolean | null = null;

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function readCollapsed(): boolean {
  if (collapsedMemory !== null) return collapsedMemory;
  try {
    return localStorage.getItem(STORAGE_KEY) === "collapsed";
  } catch {
    return false;
  }
}

function getSnapshot() {
  return readCollapsed();
}

function getServerSnapshot() {
  return false;
}

function applyCollapsedDom(collapsed: boolean) {
  document.documentElement.setAttribute("data-sidebar", collapsed ? "collapsed" : "expanded");
}

function setCollapsed(collapsed: boolean) {
  collapsedMemory = collapsed;
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "expanded");
  } catch {
    // Storage can be blocked; the choice then only lasts for this visit.
  }
  applyCollapsedDom(collapsed);
  listeners.forEach((listener) => listener());
}

function SidebarLink({
  item,
  active,
  collapsed,
}: {
  item: Destination;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? `${item.label}: ${item.hint}` : item.hint}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "justify-center px-0" : "px-2.5 py-1.5",
        active ? "bg-brand/10 text-brand" : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      {collapsed ? (
        <IconTile item={item} active={active} />
      ) : (
        <DestinationRow item={item} active={active} compact />
      )}
    </Link>
  );
}

function SidebarMenu({
  entry,
  activeHref,
  collapsed,
}: {
  entry: NavMenu;
  activeHref: string | null;
  collapsed: boolean;
}) {
  const active = entryIsActive(entry, activeHref);
  /** Manual expand while the section is not current; active sections stay open. */
  const [expanded, setExpanded] = useState(false);
  const open = active || expanded;
  const panelId = useId();
  const MenuIcon = entry.icon;

  if (collapsed) {
    return (
      <div className="flex flex-col gap-0.5" role="group" aria-label={entry.label}>
        <span
          className={cn(
            "grid min-h-11 place-items-center rounded-xl",
            active ? "bg-brand/10 text-brand" : "text-muted-foreground",
          )}
          title={entry.label}
          aria-hidden="true"
        >
          <span
            className={cn(
              "grid size-9 place-items-center rounded-xl",
              active ? "bg-brand/15 text-brand" : "bg-secondary text-brand",
            )}
          >
            <MenuIcon className="size-4" aria-hidden="true" />
          </span>
        </span>
        {entry.groups.flatMap((group) =>
          group.items.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              active={item.href === activeHref}
              collapsed
            />
          )),
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0.5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setExpanded((value) => !value)}
        className={cn(
          "flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
          active
            ? "bg-brand/10 text-brand"
            : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        )}
      >
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl",
            active ? "bg-brand/15 text-brand" : "bg-secondary text-brand",
          )}
        >
          <MenuIcon className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium">{entry.label}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 opacity-70 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div id={panelId} className="flex flex-col gap-0.5 pl-2">
          {entry.groups.map((group, index) => (
            <div key={group.label ?? index} className="flex flex-col gap-0.5">
              {group.label ? (
                <p className="px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground">{group.label}</p>
              ) : null}
              {group.items.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  active={item.href === activeHref}
                  collapsed={false}
                />
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SidebarEntry({
  entry,
  activeHref,
  collapsed,
}: {
  entry: NavEntry;
  activeHref: string | null;
  collapsed: boolean;
}) {
  if (entry.kind === "link") {
    return (
      <SidebarLink
        item={entry.item}
        active={entryIsActive(entry, activeHref)}
        collapsed={collapsed}
      />
    );
  }
  return <SidebarMenu entry={entry} activeHref={activeHref} collapsed={collapsed} />;
}

export interface SiteSidebarProps {
  user: SessionUser;
}

export function SiteSidebar({ user }: SiteSidebarProps) {
  const pathname = usePathname();
  const navId = useId();
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const entries = navFor(user.permissions, hasEstudioDesk(user));
  const activeHref = activeHrefFor(pathname, entries);

  useEffect(() => {
    applyCollapsedDom(collapsed);
  }, [collapsed]);

  if (
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/medico" ||
    pathname.startsWith("/medico/")
  ) {
    return null;
  }

  return (
    <aside
      className={cn(
        "site-sidebar sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex",
        "transition-[width] duration-200 ease-out",
        collapsed ? "w-[4.5rem]" : "w-64",
      )}
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "gap-2 px-4",
        )}
      >
        <Link
          href="/inicio"
          className={cn(
            "flex min-h-11 items-center gap-2.5 rounded-full text-base font-semibold tracking-tight text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            collapsed && "justify-center px-0",
          )}
          title="Ávila GPS"
        >
          <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-primary" />
          {collapsed ? <span className="sr-only">Ávila GPS</span> : "Ávila GPS"}
        </Link>
      </div>

      <nav
        id={navId}
        aria-label="Navegación principal"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-3",
          collapsed ? "px-2" : "px-3",
        )}
      >
        {entries.map((entry) => (
          <SidebarEntry
            key={entry.kind === "link" ? entry.item.href : entry.id}
            entry={entry}
            activeHref={activeHref}
            collapsed={collapsed}
          />
        ))}
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-sidebar-border p-2",
          collapsed ? "flex justify-center" : "",
        )}
      >
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={navId}
          aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="size-5 shrink-0" aria-hidden="true" />
              <span>Contraer</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
