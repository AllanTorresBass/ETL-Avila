"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { buildListHref, type ActiveChip } from "@/lib/list-params";

function effectiveQuery(raw: string, minLength: number): string {
  const q = raw.trim();
  return q.length >= minLength ? q : "";
}

export type FilterSelect = {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  emptyLabel: string;
};

export type FilterChipGroup = {
  param: string;
  label: string;
  value: string;
  allHref: string;
  options: { value: string; label: string; href: string; count?: number }[];
};

const SEARCH_DEBOUNCE_MS = 350;

function selectsSignature(selects: FilterSelect[]): string {
  return selects.map((s) => `${s.name}=${s.value}`).join("&");
}

function draftFromSelects(selects: FilterSelect[]): Record<string, string> {
  return Object.fromEntries(selects.map((s) => [s.name, s.value]));
}

/** Live server filters: debounced search + immediate select changes update the URL. */
export function ListFilterBar({
  searchName = "q",
  searchValue = "",
  searchPlaceholder = "Buscar…",
  searchLabel = "Buscar",
  selects = [],
  chipGroups = [],
  activeChips = [],
  clearHref,
  hash,
  carry = {},
  minQueryLength = 2,
}: {
  searchName?: string;
  searchValue?: string;
  searchPlaceholder?: string;
  searchLabel?: string;
  selects?: FilterSelect[];
  chipGroups?: FilterChipGroup[];
  activeChips?: ActiveChip[];
  clearHref?: string;
  /** Optional URL hash (e.g. `lista`) appended on filter navigation. */
  hash?: string;
  /** Params that stay in the URL when the search changes. */
  carry?: Record<string, string>;
  minQueryLength?: number;
  /** @deprecated Live filters no longer use a submit button. */
  submitLabel?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [draftQ, setDraftQ] = useState(searchValue);
  const [draftSelects, setDraftSelects] = useState(() => draftFromSelects(selects));
  const selectSig = selectsSignature(selects);
  const prevSearchValue = useRef(searchValue);
  const prevSelectSig = useRef(selectSig);

  useEffect(() => {
    const selectsChanged = prevSelectSig.current !== selectSig;
    prevSelectSig.current = selectSig;
    setDraftSelects(draftFromSelects(selects));

    if (selectsChanged) {
      prevSearchValue.current = searchValue;
      setDraftQ(searchValue);
      return;
    }

    const prev = prevSearchValue.current;
    prevSearchValue.current = searchValue;
    setDraftQ((current) => {
      const currentNorm = effectiveQuery(current, minQueryLength);
      const prevNorm = effectiveQuery(prev, minQueryLength);
      const nextNorm = effectiveQuery(searchValue, minQueryLength);
      // Keep keystrokes that are ahead of the in-flight URL update.
      if (currentNorm !== prevNorm && currentNorm !== nextNorm) return current;
      return searchValue;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync from URL props
  }, [searchValue, selectSig, minQueryLength]);

  function pushFilters(patch: Record<string, string | undefined>) {
    const qRaw = (patch[searchName] ?? draftQ).trim();
    const params: Record<string, string | undefined> = {
      [searchName]: qRaw.length >= minQueryLength ? qRaw : undefined,
    };
    for (const sel of selects) {
      const v = patch[sel.name] ?? draftSelects[sel.name];
      params[sel.name] = v || undefined;
    }
    for (const group of chipGroups) {
      const v = patch[group.param] ?? group.value;
      if (v) params[group.param] = v;
    }
    for (const [key, value] of Object.entries(carry)) {
      if (value) params[key] = value;
    }
    const href = `${buildListHref(pathname, params)}${hash ? `#${hash}` : ""}`;
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const nextQ = effectiveQuery(draftQ, minQueryLength);
      const urlQ = effectiveQuery(searchValue, minQueryLength);
      if (nextQ === urlQ) return;
      pushFilters({ [searchName]: nextQ });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
    // Intentionally depend on draftQ only — select changes navigate immediately.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce search only
  }, [draftQ]);

  function onSelectChange(name: string, value: string) {
    setDraftSelects((prev) => ({ ...prev, [name]: value }));
    pushFilters({ [name]: value || undefined });
  }

  function onSearchSubmit(e: FormEvent) {
    e.preventDefault();
    pushFilters({ [searchName]: effectiveQuery(draftQ, minQueryLength) });
  }

  const shortQuery = draftQ.trim().length > 0 && draftQ.trim().length < minQueryLength;
  const hasExtraFilters = selects.length > 0 || chipGroups.length > 0;
  const activeFilterCount =
    selects.filter((sel) => sel.value).length + chipGroups.filter((group) => group.value).length;
  const [expanded, setExpanded] = useState(activeFilterCount > 0);
  const panelId = "filtros-adicionales";

  return (
    <div className="space-y-3">
      <form className="flex flex-wrap items-center gap-3" onSubmit={onSearchSubmit} role="search">
        <div className="relative min-w-[12rem] flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            name={searchName}
            type="search"
            value={draftQ}
            onChange={(e) => setDraftQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-12 rounded-full border-border bg-card pl-11 text-base"
            aria-label={searchLabel}
            autoComplete="off"
          />
        </div>
        {hasExtraFilters ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={panelId}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4 text-brand" />
            Más filtros
            {activeFilterCount > 0 ? (
              <span className="grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white">
                {activeFilterCount}
                <span className="sr-only"> activos</span>
              </span>
            ) : null}
          </button>
        ) : null}
        {clearHref && (activeFilterCount > 0 || activeChips.length > 0 || searchValue) ? (
          <Link
            href={clearHref}
            className="inline-flex min-h-12 items-center rounded-full px-4 text-sm font-medium text-brand underline-offset-4 hover:underline"
          >
            Quitar filtros
          </Link>
        ) : null}
      </form>

      {shortQuery ? (
        <p role="status" className="text-sm text-muted-foreground">
          Escribe al menos {minQueryLength} letras o números para buscar.
        </p>
      ) : null}

      {hasExtraFilters && expanded ? (
        <div
          id={panelId}
          className="space-y-5 rounded-3xl border border-border bg-card p-4 sm:p-5"
        >
          {selects.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {selects.map((sel) => (
                <label key={sel.name} className="block text-sm font-medium text-foreground">
                  {sel.label}
                  <select
                    name={sel.name}
                    value={draftSelects[sel.name] ?? ""}
                    onChange={(e) => onSelectChange(sel.name, e.target.value)}
                    className="mt-1.5 block h-12 w-full rounded-xl border border-border bg-background px-4 text-sm"
                  >
                    <option value="">{sel.emptyLabel}</option>
                    {sel.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ) : null}

          {chipGroups.map((group) => (
            <div key={group.param} className="space-y-2">
              <p className="text-sm font-medium text-foreground">{group.label}</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label={group.label}>
                <Link
                  href={group.allHref}
                  aria-pressed={!group.value}
                  className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${
                    !group.value
                      ? "bg-brand text-white"
                      : "border border-border bg-background text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  Todos
                </Link>
                {group.options.map((o) => (
                  <Link
                    key={o.value}
                    href={o.href}
                    aria-pressed={group.value === o.value}
                    className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${
                      group.value === o.value
                        ? "bg-brand text-white"
                        : "border border-border bg-background text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {o.label}
                    {o.count != null ? ` (${o.count})` : ""}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap gap-2" aria-label="Filtros activos">
          {activeChips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.clearHref}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-sm font-medium text-foreground"
            >
              {chip.label}
              <span aria-hidden="true">×</span>
              <span className="sr-only">Quitar filtro {chip.label}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
