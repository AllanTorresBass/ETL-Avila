"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { buildListHref } from "@/lib/list-params";

const SEARCH_DEBOUNCE_MS = 350;

export interface CitaDeskSearchProps {
  value: string;
  carry: Record<string, string | undefined>;
}

function effectiveQuery(raw: string): string {
  const q = raw.trim();
  return q.length >= 2 ? q : "";
}

export function CitaDeskSearch({ value, carry }: CitaDeskSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState(value);
  const prevValue = useRef(value);
  const carryKey = JSON.stringify(carry);

  useEffect(() => {
    const previous = prevValue.current;
    prevValue.current = value;
    setDraft((current) => {
      const currentNorm = effectiveQuery(current);
      const prevNorm = effectiveQuery(previous);
      const nextNorm = effectiveQuery(value);
      if (currentNorm !== prevNorm && currentNorm !== nextNorm) return current;
      return value;
    });
  }, [value]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const nextQ = effectiveQuery(draft);
      const urlQ = effectiveQuery(value);
      if (nextQ === urlQ) return;
      const href = buildListHref(pathname, { ...carry, q: nextQ || undefined });
      startTransition(() => {
        router.push(href, { scroll: false });
      });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [draft, value, carry, carryKey, pathname, router]);

  const shortQuery = draft.trim().length === 1;

  return (
    <div className="space-y-2">
      <form
        role="search"
        className="relative"
        onSubmit={(event) => {
          event.preventDefault();
          const href = buildListHref(pathname, { ...carry, q: effectiveQuery(draft) || undefined });
          startTransition(() => {
            router.push(href, { scroll: false });
          });
        }}
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          name="q"
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Buscar paciente"
          aria-label="Buscar paciente en la agenda"
          autoComplete="off"
          className="h-11 rounded-full border-border bg-card pl-11 text-base"
        />
      </form>
      {shortQuery ? (
        <p role="status" className="text-sm text-muted-foreground">
          Escribe al menos 2 letras o números para buscar.
        </p>
      ) : null}
    </div>
  );
}
