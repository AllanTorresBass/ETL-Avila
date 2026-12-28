"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { Popover, Tooltip } from "radix-ui";
import { DestinationRow, IconTile, NavBadge } from "@/components/nav-destination";
import { openCommandPalette } from "@/components/command-palette";
import {
  activeHrefFor,
  badgeCountFor,
  canSee,
  entryIsActive,
  navFor,
  NUEVA_CITA,
  type Destination,
  type NavCounts,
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

function itemClass(active: boolean, collapsed: boolean) {
  return cn(
    "relative flex min-h-11 items-center gap-3 rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
    collapsed ? "justify-center px-0" : "px-2.5 py-1.5",
    active
      ? "bg-brand/10 text-brand before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brand"
      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  );
}

function SidebarLink({
  item,
  active,
  collapsed,
  badge,
}: {
  item: Destination;
  active: boolean;
  collapsed: boolean;
  badge: number;
}) {
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={itemClass(active, collapsed)}
    >
      {collapsed ? (
        <span className="relative">
          <IconTile item={item} active={active} />
          {badge > 0 ? (
            <NavBadge count={badge} className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]" />
          ) : null}
        </span>
      ) : (
        <DestinationRow item={item} active={active} compact badge={badge} />
      )}
    </Link>
  );

  if (!collapsed) return link;

  return (
    <Tooltip.Root delayDuration={300}>
      <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          className="z-50 rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-md"
        >
          {item.label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function SidebarMenu({
  entry,
  activeHref,
  collapsed,
  counts,
}: {
  entry: NavMenu;
  activeHref: string | null;
  collapsed: boolean;
  counts: NavCounts;
}) {
  const active = entryIsActive(entry, activeHref);
  /** Starts open on the current section; the header can still close it. */
  const [expanded, setExpanded] = useState(active);
  const [flyout, setFlyout] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const open = expanded;
  const panelId = useId();
  const MenuIcon = entry.icon;
  const items = entry.groups.flatMap((group) => group.items);

  const clearClose = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  useEffect(() => () => clearClose(), []);

  if (collapsed) {
    return (
      <Popover.Root open={flyout} onOpenChange={setFlyout}>
        <Popover.Trigger
          type="button"
          aria-label={entry.label}
          aria-expanded={flyout}
          onMouseEnter={() => {
            clearClose();
            setFlyout(true);
          }}
          onMouseLeave={() => {
            clearClose();
            closeTimer.current = window.setTimeout(() => setFlyout(false), 120);
          }}
          className={cn(itemClass(active, true), "w-full")}
        >
          <span
            className={cn(
              "grid size-9 place-items-center rounded-xl",
              active ? "bg-brand/15 text-brand" : "bg-secondary text-brand",
            )}
          >
            <MenuIcon className="size-4" aria-hidden="true" />
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="right"
            align="start"
            sideOffset={8}
            onMouseEnter={() => {
              clearClose();
              setFlyout(true);
            }}
            onMouseLeave={() => {
              clearClose();
              closeTimer.current = window.setTimeout(() => setFlyout(false), 120);
            }}
            className="z-50 w-64 rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            <p className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">{entry.label}</p>
            {items.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={item.href === activeHref}
                collapsed={false}
                badge={badgeCountFor(item.href, counts)}
              />
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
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
                  badge={badgeCountFor(item.href, counts)}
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
  counts,
}: {
  entry: NavEntry;
  activeHref: string | null;
  collapsed: boolean;
  counts: NavCounts;
}) {
  if (entry.kind === "link") {
    return (
      <SidebarLink
        item={entry.item}
        active={entryIsActive(entry, activeHref)}
        collapsed={collapsed}
        badge={badgeCountFor(entry.item.href, counts)}
      />
    );
  }
  return (
    <SidebarMenu
      key={`${entry.id}:${activeHref ?? ""}`}
      entry={entry}
      activeHref={activeHref}
      collapsed={collapsed}
      counts={counts}
    />
  );
}

export interface SiteSidebarProps {
  user: SessionUser;
  counts: NavCounts;
}

export function SiteSidebar({ user, counts }: SiteSidebarProps) {
  const pathname = usePathname();
  const navId = useId();
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const entries = navFor(user.permissions, hasEstudioDesk(user));
  const activeHref = activeHrefFor(pathname, entries);
  const canBook = canSee(user.permissions, NUEVA_CITA);
  const onNueva = pathname === NUEVA_CITA.href || pathname.startsWith(`${NUEVA_CITA.href}/`);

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
    <Tooltip.Provider delayDuration={300}>
      <aside
        className={cn(
          "site-sidebar sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex",
          "transition-[width] duration-200 ease-out motion-reduce:transition-none",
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
            <Image src="/logo.png" alt="" width={28} height={28} className="size-7 shrink-0 rounded-full object-contain" />
            {collapsed ? <span className="sr-only">Ávila GPS</span> : "Ávila GPS"}
          </Link>
        </div>

        <div className={cn("flex shrink-0 flex-col gap-2 border-b border-sidebar-border py-3", collapsed ? "px-2" : "px-3")}>
          <button
            type="button"
            onClick={() => openCommandPalette()}
            aria-label="Buscar"
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-xl text-sm text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "justify-center px-0" : "border border-sidebar-border bg-background px-2.5",
            )}
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            {collapsed ? null : (
              <>
                <span className="min-w-0 flex-1 text-left">Buscar</span>
                <kbd className="rounded-md border border-sidebar-border px-1.5 py-0.5 text-[11px]">⌘K</kbd>
              </>
            )}
          </button>
          {canBook && !onNueva ? (
            <Link
              href={NUEVA_CITA.href}
              title={NUEVA_CITA.label}
              aria-label={collapsed ? NUEVA_CITA.label : undefined}
              className={cn(
                "btn-green-gradient inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring",
                collapsed ? "px-0" : "px-4",
              )}
            >
              <NUEVA_CITA.icon className="size-4" aria-hidden="true" />
              {collapsed ? null : NUEVA_CITA.label}
            </Link>
          ) : null}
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
              counts={counts}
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
    </Tooltip.Provider>
  );
}
