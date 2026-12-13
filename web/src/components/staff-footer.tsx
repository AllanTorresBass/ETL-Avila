"use client";

import { usePathname } from "next/navigation";

export function StaffFooter() {
  const pathname = usePathname();
  if (
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/medico" ||
    pathname.startsWith("/medico/")
  ) {
    return null;
  }

  return (
    <footer className="mx-auto max-w-6xl px-4 pt-2 pb-28 text-center text-xs text-muted-foreground sm:px-6 lg:pb-10">
      Ávila GPS · Uso interno del equipo. Por privacidad, no compartas rutas de archivos que incluyan nombres de pacientes.
    </footer>
  );
}
