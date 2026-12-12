"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Popover } from "radix-ui";
import useSWR from "swr";
import { markAllNotificationsRead, markNotificationRead } from "@/app/notification-actions";
import { badgeLabel, fullDate, timeAgo, unreadLabel } from "@/lib/notification-format";
import { NOTIFICATION_GROUPS } from "@/lib/notification-kinds";
import type { NotificationItem } from "@/lib/notification-data";
import { cn } from "@/lib/utils";

type Feed = { unread: number; items: NotificationItem[] };

const POLL_MS = 60_000;

async function fetchFeed(url: string): Promise<Feed> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) throw new Error("notifications_unavailable");
  return response.json();
}

function Row({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.read ? "bg-transparent" : "bg-brand")}
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", item.read ? "text-foreground" : "font-semibold text-foreground")}>
          {item.title}
        </span>
        {item.body ? <span className="mt-0.5 block text-xs text-muted-foreground">{item.body}</span> : null}
        <span className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{NOTIFICATION_GROUPS[item.group]}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={item.createdAt} title={fullDate(item.createdAt)}>
            {timeAgo(item.createdAt)}
          </time>
        </span>
      </span>
    </>
  );
  const rowClass =
    "flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

  if (item.href) {
    return (
      <Link href={item.href} onClick={() => onOpen(item)} className={rowClass}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onOpen(item)} className={rowClass}>
      {content}
    </button>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data, mutate } = useSWR<Feed>("/api/notifications", fetchFeed, {
    refreshInterval: POLL_MS,
    revalidateOnFocus: true,
    shouldRetryOnError: false,
  });

  const unread = data?.unread ?? 0;
  const items = data?.items ?? [];

  async function openItem(item: NotificationItem) {
    setOpen(false);
    if (item.read) return;
    await mutate(
      async (current) => {
        await markNotificationRead(item.id);
        return current;
      },
      {
        optimisticData: (current) =>
          current
            ? {
                unread: Math.max(0, current.unread - 1),
                items: current.items.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)),
              }
            : { unread: 0, items: [] },
        rollbackOnError: true,
        revalidate: true,
      },
    );
  }

  async function readAll() {
    await mutate(
      async (current) => {
        await markAllNotificationsRead();
        return current;
      },
      {
        optimisticData: (current) =>
          current
            ? { unread: 0, items: current.items.map((entry) => ({ ...entry, read: true })) }
            : { unread: 0, items: [] },
        rollbackOnError: true,
        revalidate: true,
      },
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        type="button"
        className="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-secondary"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] leading-5 font-semibold text-background"
          >
            {badgeLabel(unread)}
          </span>
        ) : null}
        <span className="sr-only">{unreadLabel(unread)}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          aria-label="Notificaciones"
          className="z-50 w-96 max-w-[calc(100vw-2rem)] origin-(--radix-popover-content-transform-origin) overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Notificaciones</h2>
            {unread > 0 ? (
              <button
                type="button"
                onClick={readAll}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-brand outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CheckCheck className="size-4" aria-hidden="true" />
                Marcar todo como leído
              </button>
            ) : null}
          </div>
          <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-1.5">
            {items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {data ? "No tienes notificaciones." : "Cargando…"}
              </p>
            ) : (
              <ul className="space-y-0.5">
                {items.map((item) => (
                  <li key={item.id}>
                    <Row item={item} onOpen={openItem} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
