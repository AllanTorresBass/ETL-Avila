"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Dialog } from "radix-ui";
import { can } from "@/lib/access";
import { paletteDestinationsFor, type Destination } from "@/lib/navigation";
import { hasEstudioDesk } from "@/lib/estudio-desk-access";
import type { SessionUser } from "@/lib/session-db";
import { cn } from "@/lib/utils";
import { IconTile } from "@/components/nav-destination";

export const COMMAND_PALETTE_EVENT = "avila-command-palette";

export function openCommandPalette() {
  window.dispatchEvent(new Event(COMMAND_PALETTE_EVENT));
}

type PersonHit = {
  id: string;
  full_name: string | null;
  identity_number: string | null;
};

function isPersonHit(value: unknown): value is PersonHit {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string";
}

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es");
}

export interface CommandPaletteProps {
  user: SessionUser;
}

export function CommandPalette({ user }: CommandPaletteProps) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<PersonHit[]>([]);
  const [peopleState, setPeopleState] = useState<"idle" | "loading" | "error">("idle");
  const desk = hasEstudioDesk(user);
  const destinations = useMemo(
    () => paletteDestinationsFor(user.permissions, desk),
    [user.permissions, desk],
  );
  const canSearchPeople = can(user.permissions, "personas.read");
  const trimmed = query.trim();
  const showPeople = canSearchPeople && trimmed.length >= 2;

  const resetSearch = () => {
    setQuery("");
    setPeople([]);
    setPeopleState("idle");
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) resetSearch();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(COMMAND_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open || !showPeople) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPeopleState("loading");
      fetch(`/api/v1/personas?q=${encodeURIComponent(trimmed)}`, {
        credentials: "same-origin",
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("unavailable");
          const body: unknown = await response.json();
          const rows =
            body && typeof body === "object" && Array.isArray((body as { rows?: unknown }).rows)
              ? (body as { rows: unknown[] }).rows.filter(isPersonHit)
              : [];
          setPeople(rows.slice(0, 8));
          setPeopleState("idle");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setPeople([]);
          setPeopleState("error");
        });
    }, 200);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, showPeople, trimmed]);

  const needle = fold(trimmed);
  const matched = destinations.filter((item) => {
    if (!needle) return true;
    return fold(`${item.label} ${item.hint}`).includes(needle);
  });

  const go = (href: string) => {
    handleOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          className="fixed top-[12vh] left-1/2 z-50 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-3xl border border-border bg-popover text-popover-foreground shadow-lg outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <Dialog.Title className="sr-only">Buscar en el lector</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor={inputId} className="sr-only">
              Buscar una pantalla o una persona
            </label>
            <input
              ref={inputRef}
              id={inputId}
              value={query}
              onChange={(event) => {
                const next = event.target.value;
                setQuery(next);
                if (canSearchPeople && next.trim().length >= 2) {
                  setPeopleState("loading");
                } else {
                  setPeople([]);
                  setPeopleState("idle");
                }
              }}
              placeholder="Busca una pantalla o una persona"
              autoComplete="off"
              className="h-14 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground sm:inline">
              esc
            </kbd>
          </div>
          <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
            {matched.length > 0 ? (
              <section aria-label="Pantallas">
                <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Pantallas</p>
                <ul>
                  {matched.map((item) => (
                    <li key={item.href}>
                      <PaletteRow item={item} onSelect={() => go(item.href)} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <p className="px-3 py-4 text-sm text-muted-foreground">No hay pantallas con ese nombre.</p>
            )}
            {showPeople ? (
              <section aria-label="Personas" className="mt-2 border-t border-border pt-2">
                <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Personas</p>
                {peopleState === "loading" ? (
                  <p role="status" className="px-3 py-3 text-sm text-muted-foreground">
                    Buscando…
                  </p>
                ) : peopleState === "error" ? (
                  <p role="status" className="px-3 py-3 text-sm text-muted-foreground">
                    No pudimos buscar personas ahora.
                  </p>
                ) : people.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-muted-foreground">No se encontraron personas.</p>
                ) : (
                  <ul>
                    {people.map((person) => (
                      <li key={person.id}>
                        <button
                          type="button"
                          onClick={() => go(`/personas/${person.id}`)}
                          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {person.full_name?.trim() || "Sin nombre"}
                            </span>
                            {person.identity_number ? (
                              <span className="block truncate text-xs text-muted-foreground">
                                {person.identity_number}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PaletteRow({ item, onSelect }: { item: Destination; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <IconTile item={item} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">{item.label}</span>
        <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
      </span>
    </button>
  );
}
