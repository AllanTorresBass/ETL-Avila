"use client";

import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { foldPersonQuery } from "@/lib/person-fold";
import { cn } from "@/lib/utils";

export type SearchSelectOption = {
  value: string;
  label: string;
  group?: string;
  nested?: boolean;
};

function matches(text: string, query: string): boolean {
  const needle = foldPersonQuery(query);
  if (!needle) return true;
  const folded = foldPersonQuery(text);
  return needle.split(" ").every((token) => folded.includes(token));
}

export function SearchSelect({
  name,
  label,
  value,
  options,
  placeholder,
  emptyChoice,
  hint,
  disabled = false,
  onChange,
}: {
  name: string;
  label: string;
  value: string;
  options: SearchSelectOption[];
  placeholder: string;
  emptyChoice?: string;
  hint?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const listId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = options.find((option) => option.value === value);
  const rows = useMemo(() => {
    const found = options.filter((option) => !filtering || !query || matches(option.label, query));
    if (!emptyChoice) return found;
    if (filtering && query && !matches(emptyChoice, query)) return found;
    return [{ value: "", label: emptyChoice }, ...found];
  }, [emptyChoice, filtering, options, query]);
  const current = rows.length === 0 ? 0 : Math.min(active, rows.length - 1);
  const shown = filtering ? query : (selected?.label ?? "");

  useEffect(() => {
    if (!open || rows.length === 0) return;
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: "nearest" });
  }, [current, listId, open, rows.length]);

  useEffect(() => {
    if (open && !filtering) inputRef.current?.select();
  }, [filtering, open]);

  function close() {
    setOpen(false);
    setFiltering(false);
    setQuery("");
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  function openList() {
    if (disabled) return;
    const at = options.findIndex((option) => option.value === value);
    setOpen(true);
    setFiltering(false);
    setQuery("");
    setActive(emptyChoice ? (value && at >= 0 ? at + 1 : 0) : Math.max(at, 0));
    inputRef.current?.focus();
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative", open && "z-30")}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <label htmlFor={inputId} className="block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <div
        className={cn(
          "mt-1 flex min-h-11 items-center rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-ring",
          disabled && "opacity-60",
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && rows.length > 0 ? `${listId}-${current}` : undefined}
          value={shown}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onFocus={(event) => event.currentTarget.select()}
          onClick={() => {
            if (!open) openList();
          }}
          onChange={(event) => {
            if (disabled) return;
            setOpen(true);
            setFiltering(true);
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) openList();
              else setActive((index) => Math.min(index + 1, Math.max(rows.length - 1, 0)));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              if (!open) openList();
              else setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              const option = rows[current];
              if (option) choose(option.value);
            } else if (event.key === "Escape") {
              event.preventDefault();
              close();
            }
          }}
          className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        {value && !disabled ? (
          <button
            type="button"
            aria-label={`Quitar ${label.toLowerCase()}`}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange("");
              setOpen(true);
              setFiltering(false);
              setQuery("");
              setActive(0);
              inputRef.current?.focus();
            }}
            className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-brand/10 hover:text-brand"
          >
            <X className="size-4" />
          </button>
        ) : null}
        <button
          type="button"
          aria-label={open ? `Cerrar ${label.toLowerCase()}` : `Abrir ${label.toLowerCase()}`}
          tabIndex={-1}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => (open ? close() : openList())}
          className="mr-1 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-brand/10 hover:text-brand disabled:hover:bg-transparent"
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {disabled ? null : <input type="hidden" name={name} value={value} />}
      {hint && !open ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      {open ? (
        <div className="absolute top-full right-0 left-0 z-30 mt-1 overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
          <ul id={listId} role="listbox" aria-label={label} className="max-h-[min(18rem,45vh)] overflow-auto overscroll-contain p-1">
            {rows.length === 0 ? (
              <li className="px-3 py-3 text-sm text-muted-foreground">Ninguna coincidencia</li>
            ) : (
              rows.map((option, index) => {
                const previous = rows[index - 1];
                const header = option.group && option.group !== previous?.group ? option.group : null;
                const picked = option.value === value && option.value !== "";
                return (
                  <li key={`${option.group ?? ""}-${option.value}-${index}`}>
                    {header ? (
                      <p className="sticky top-0 bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
                        {header}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={picked}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(option.value)}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm",
                        option.nested && "pl-6",
                        index === current ? "bg-brand/10 text-foreground" : "text-foreground",
                        picked && "font-medium text-brand",
                      )}
                    >
                      <span>{option.label}</span>
                      {picked ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          {filtering && query ? (
            <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
              {rows.length === 1 ? "1 coincidencia" : `${rows.length} coincidencias`}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
