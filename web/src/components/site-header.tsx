"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, House, LogOut, Search } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { ACCESS_ROLE_HINTS } from "@/lib/access";
import {
  ACCESO,
  EMPTY_NAV_COUNTS,
  NUEVA_CITA,
  PERFIL,
  canSee,
  isCurrent,
  type NavCounts,
} from "@/lib/navigation";
import { DestinationRow } from "@/components/nav-destination";
import { CommandPalette, openCommandPalette } from "@/components/command-palette";
import { ImpersonationBanner, StopImpersonationButton } from "@/components/impersonation-banner";
import { stopImpersonation } from "@/app/impersonation-actions";
import { UserAvatar } from "@/components/user-avatar";
import type { SessionUser } from "@/lib/session-db";
import { cn } from "@/lib/utils";
import { HelpToggle } from "@/components/help-toggle";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/(reader)/sign-in/actions";

const menuContentClass =
  "z-50 w-80 max-w-[calc(100vw-2rem)] origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95";

const menuItemClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none select-none data-[highlighted]:bg-secondary";

function initials(user: SessionUser) {
  const source = user.fullName?.trim() || user.email;
  const parts = source.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? source;
  const second = parts[1];
  if (second) return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  return first.slice(0, 2).toUpperCase();
}

function NewAppointmentButton({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  if (!canSee(user.permissions, NUEVA_CITA) || isCurrent(pathname, NUEVA_CITA.href)) return null;
  return (
    <Link
      href={NUEVA_CITA.href}
      title={NUEVA_CITA.label}
      className="hidden size-11 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
    >
      <CalendarPlus className="size-5" aria-hidden="true" />
      <span className="sr-only">{NUEVA_CITA.label}</span>
    </Link>
  );
}

function AccountMenu({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const showAcceso = canSee(user.permissions, ACCESO);
  const accesoActive = isCurrent(pathname, ACCESO.href);
  const perfilActive = isCurrent(pathname, PERFIL.href);
  const roleLabel = user.roleName;
  const roleHint = (ACCESS_ROLE_HINTS as Record<string, string | undefined>)[user.role];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        type="button"
        className={cn(
          "inline-flex size-11 cursor-pointer items-center justify-center rounded-full outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-secondary",
          perfilActive && "bg-brand/10",
        )}
      >
        <UserAvatar src={user.avatarUrl} initials={initials(user)} className="size-9 text-xs" />
        <span className="sr-only">Mi cuenta ({roleLabel})</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className={menuContentClass}>
          <DropdownMenu.Label className="px-3 py-2.5">
            <span className="block text-sm font-medium text-foreground">{user.fullName?.trim() || "Mi cuenta"}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{user.email}</span>
            <span className="mt-2 inline-flex rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
              {roleLabel}
            </span>
            {roleHint ? <span className="mt-1 block text-xs text-muted-foreground">{roleHint}</span> : null}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          {user.actor ? (
            <form action={stopImpersonation}>
              <DropdownMenu.Item asChild>
                <StopImpersonationButton className={menuItemClass} />
              </DropdownMenu.Item>
            </form>
          ) : null}
          <DropdownMenu.Item asChild>
            <Link
              href={PERFIL.href}
              aria-current={perfilActive ? "page" : undefined}
              className={cn(menuItemClass, perfilActive && "bg-brand/10")}
            >
              <DestinationRow item={PERFIL} active={perfilActive} />
            </Link>
          </DropdownMenu.Item>
          {showAcceso ? (
            <DropdownMenu.Item asChild>
              <Link
                href={ACCESO.href}
                aria-current={accesoActive ? "page" : undefined}
                className={cn(menuItemClass, accesoActive && "bg-brand/10")}
              >
                <DestinationRow item={ACCESO} active={accesoActive} />
              </Link>
            </DropdownMenu.Item>
          ) : null}
          <form action={signOut}>
            <DropdownMenu.Item asChild>
              <button type="submit" className={cn(menuItemClass, "w-full")}>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
                  <LogOut className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground">Cerrar sesión</span>
                  <span className="block text-xs text-muted-foreground">Salir de forma segura</span>
                </span>
              </button>
            </DropdownMenu.Item>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export interface SiteHeaderProps {
  user: SessionUser | null;
  counts?: NavCounts;
}

export function SiteHeader({ user, counts = EMPTY_NAV_COUNTS }: SiteHeaderProps) {
  const pathname = usePathname();
  const onSignIn = pathname === "/sign-in" || pathname.startsWith("/sign-in/");
  if (
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/medico" ||
    pathname.startsWith("/medico/")
  ) {
    return null;
  }

  return (
    <>
      <header className="site-header sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="@container flex h-16 items-center gap-3 px-4 max-[359px]:gap-2 max-[359px]:px-3 sm:px-6">
          <Link
            href={user ? "/inicio" : "/"}
            className={cn(
              "mr-1 flex min-h-11 shrink-0 items-center gap-2.5 rounded-full pr-2 text-base font-semibold tracking-tight whitespace-nowrap text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
              user && "lg:hidden",
            )}
          >
            <span aria-hidden="true" className="size-3 rounded-full bg-primary" />
            Ávila GPS
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1 max-[359px]:gap-0">
            {user ? null : (
              <Link
                href="/"
                aria-label="Volver al inicio"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring sm:px-4"
              >
                <House className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Volver al inicio</span>
              </Link>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => openCommandPalette()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Search className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Buscar</span>
                <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 text-[11px] lg:inline">⌘K</kbd>
                <span className="sr-only sm:hidden">Buscar</span>
              </button>
            ) : null}
            {user ? <NewAppointmentButton user={user} /> : null}
            {user ? <span aria-hidden="true" className="mx-1.5 hidden h-6 w-px bg-border sm:block" /> : null}
            {user ? <HelpToggle /> : null}
            {user ? <NotificationBell /> : null}
            <ThemeToggle />
            {user ? (
              <AccountMenu user={user} />
            ) : onSignIn ? null : (
              <Link
                href="/sign-in"
                className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium text-brand"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>
        {user?.actor ? (
          <ImpersonationBanner name={user.fullName?.trim() || user.email} />
        ) : null}
      </header>
      {user ? <CommandPalette user={user} /> : null}
      {user ? <MobileTabBar user={user} counts={counts} /> : null}
    </>
  );
}
