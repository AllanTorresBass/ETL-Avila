"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Old hash links still open the matching work tab. */
export function CitaDeskHash() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const hash = window.location.hash;
    const panel =
      hash === "#ordenes-por-agendar" ? "ordenes" : hash === "#tratamientos-por-aplicar" ? "tratamientos" : "";
    if (!panel || searchParams.get("panel") === panel) return;
    const next = new URLSearchParams(searchParams.toString());
    next.set("panel", panel);
    router.replace(`${pathname}?${next.toString()}${hash}`, { scroll: false });
  }, [pathname, router, searchParams]);

  return null;
}
