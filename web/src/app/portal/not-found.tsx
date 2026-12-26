import Link from "next/link";

export default function PortalNotFound() {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
      <p className="text-lg font-medium text-foreground">No encontramos esa cita</p>
      <p className="mt-2 text-sm text-muted-foreground text-pretty">
        El enlace no existe o no pertenece a tu cuenta.
      </p>
      <Link
        href="/portal"
        className="btn-green-gradient mt-6 inline-flex rounded-full px-5 py-2.5 text-xs font-medium text-white"
      >
        Volver al portal
      </Link>
    </div>
  );
}
