"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, MoreHorizontal, Search, X } from "lucide-react";
import { StopImpersonationForm } from "@/components/impersonation-banner";
import { openCommandPalette } from "@/components/command-palette";
import { NavBadge } from "@/components/nav-destination";
import {
  activeHrefFor,
  badgeCountFor,
  canSee,
  drawerSectionsFor,
  isCurrent,
  mobileTabsFor,
  navFor,
  NUEVA_CITA,
  PERFIL,
  type Destination,
  type NavCounts,
} from "@/lib/navigation";
import { hasEstudioDesk } from "@/lib/estudio-desk-access";
import type { SessionUser } from "@/lib/session-db";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { signOut } from "@/app/(reader)/sign-in/actions";

function DrawerLink({
  item,
  active,
  badge,
  onNavigate,
}: {
  item: Destination;
  active: boolean;
  badge: number;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "bg-brand/10" : "active:bg-secondary",
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          active ? "bg-brand/15 text-brand" : "bg-secondary text-brand",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-medium", active ? "text-brand" : "text-foreground")}>
          {item.label}
        </span>
        <span className="block text-xs text-muted-foreground">{item.hint}</span>
      </span>
      <NavBadge count={badge} />
    </Link>
  );
}

export interface MobileTabBarProps {
  user: SessionUser;
  counts: NavCounts;
}

export function MobileTabBar({ user, counts }: MobileTabBarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const tabs = mobileTabsFor(user.permissions);
  const desk = hasEstudioDesk(user);
  const drawerSections = drawerSectionsFor(user.permissions, desk);
  const activeHref = activeHrefFor(pathname, navFor(user.permissions, desk));
  const canBook = canSee(user.permissions, NUEVA_CITA);
  const onATab = tabs.some((item) => isCurrent(pathname, item.href));
  const moreActive = !onATab && activeHref !== null;
  const close = () => setOpen(false);

  return (
    <nav
      aria-label="Navegación principal"
      className="mobile-tab-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {tabs.map((item) => {
          const active = isCurrent(pathname, item.href);
          const Icon = item.icon;
          const badge = badgeCountFor(item.href, counts);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "text-brand" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "relative grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-brand/12",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {badge > 0 ? (
                    <NavBadge count={badge} className="absolute -top-1 -right-0.5 h-4 min-w-4 px-1 text-[10px]" />
                  ) : null}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  moreActive ? "text-brand" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    moreActive && "bg-brand/12",
                  )}
                >
                  <MoreHorizontal className="size-5" aria-hidden="true" />
                </span>
                Más
              </button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              showCloseButton={false}
              className="max-h-[85dvh] gap-0 rounded-t-3xl pb-[env(safe-area-inset-bottom)]"
            >
              <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                <div className="min-w-0">
                  <SheetTitle className="text-lg font-semibold">Todo el menú</SheetTitle>
                  <SheetDescription className="truncate">{user.fullName?.trim() || user.email}</SheetDescription>
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-5" aria-hidden="true" />
                  <span className="sr-only">Cerrar</span>
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    openCommandPalette();
                  }}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
                    <Search className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-foreground">Buscar</span>
                </button>
                {canBook ? (
                  <DrawerLink
                    item={NUEVA_CITA}
                    active={isCurrent(pathname, NUEVA_CITA.href)}
                    badge={0}
                    onNavigate={close}
                  />
                ) : null}
                {drawerSections.map((section) => (
                  <section key={section.id} aria-label={section.label}>
                    <h2 className="px-3 pb-1 text-xs font-medium text-muted-foreground">{section.label}</h2>
                    {section.items.map((item) => (
                      <DrawerLink
                        key={item.href}
                        item={item}
                        active={item.href === activeHref}
                        badge={badgeCountFor(item.href, counts)}
                        onNavigate={close}
                      />
                    ))}
                  </section>
                ))}
                <section aria-label="Mi cuenta" className="border-t border-border pt-3">
                  {user.actor ? (
                    <StopImpersonationForm className="min-h-14 rounded-2xl px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary" />
                  ) : null}
                  <DrawerLink
                    item={PERFIL}
                    active={isCurrent(pathname, PERFIL.href)}
                    badge={0}
                    onNavigate={close}
                  />
                  <form action={signOut}>
                    <button
                      type="submit"
                      className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
                        <LogOut className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-foreground">Cerrar sesión</span>
                    </button>
                  </form>
                </section>
              </div>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
