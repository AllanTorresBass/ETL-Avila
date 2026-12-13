"use client";

import { usePathname } from "next/navigation";
import { stopImpersonation } from "@/app/impersonation-actions";

export function ImpersonationBanner({ name }: { name: string | null }) {
  const pathname = usePathname();
  if (!name) return null;
  if (pathname === "/portal" || pathname.startsWith("/portal/")) return null;
  return (
    <div className="border-b border-border bg-brand/10">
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
