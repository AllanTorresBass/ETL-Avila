"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { buildListHref } from "@/lib/list-params";

export interface CitaAssigneeSelectProps {
  value: string;
  options: { value: string; label: string }[];
  carry: Record<string, string | undefined>;
}

export function CitaAssigneeSelect({ value, options, carry }: CitaAssigneeSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  return (
    <label className="block min-w-[12rem] flex-1 text-xs font-medium text-muted-foreground">
      Médico o servicio
      <select
        value={value}
        aria-label="Médico o servicio"
        className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-card px-4 text-sm text-foreground"
        onChange={(event) => {
          const quien = event.target.value;
          const href = buildListHref(pathname, { ...carry, quien: quien || undefined });
          startTransition(() => {
            router.push(href, { scroll: false });
          });
        }}
      >
        <option value="">Todos</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
