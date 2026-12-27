import { Skeleton } from "@/components/ui/skeleton";

export default function PortalCitaLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando la cita">
      <Skeleton className="h-11 w-44 rounded-full" />
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="h-4 w-28 rounded-lg" />
        <Skeleton className="mt-3 h-8 w-48 rounded-xl" />
        <Skeleton className="mt-4 h-6 w-64 rounded-full" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
      <div className="space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="h-6 w-56 rounded-xl" />
        <Skeleton className="h-4 w-72 rounded-lg" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}
