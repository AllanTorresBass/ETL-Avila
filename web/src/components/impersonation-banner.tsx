"use client";

import type { ComponentProps } from "react";
import { Undo2 } from "lucide-react";
import { stopImpersonation } from "@/app/impersonation-actions";
import { cn } from "@/lib/utils";

export function ImpersonationBanner({ name }: { name: string }) {
  return (
    <div className="border-t border-border bg-background">
      <form
        action={stopImpersonation}
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <p role="status" className="text-sm text-foreground">
          Estás viendo la cuenta de {name}.
        </p>
        <button
          type="submit"
          className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium text-white hover:opacity-90"
        >
          Volver a mi cuenta
        </button>
      </form>
    </div>
  );
}

export function StopImpersonationButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button {...props} type="submit" className={cn("flex w-full items-center gap-3", className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
        <Undo2 className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-medium text-foreground">Volver a mi cuenta</span>
        <span className="block text-xs text-muted-foreground">Dejar esta cuenta y volver a la tuya</span>
      </span>
    </button>
  );
}

export function StopImpersonationForm({ className }: { className?: string }) {
  return (
    <form action={stopImpersonation}>
      <StopImpersonationButton className={className} />
    </form>
  );
}
