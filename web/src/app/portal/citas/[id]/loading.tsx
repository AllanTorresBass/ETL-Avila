import { Skeleton } from "@/components/ui/skeleton";

export default function PortalCitaLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando la cita">
      <Skeleton className="h-11 w-44 rounded-full" />
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="h-4 w-20 rounded-lg" />
        <Skeleton className="mt-3 h-8 w-56 rounded-xl" />
        <Skeleton className="mt-3 h-4 w-72 rounded-lg" />
        <Skeleton className="mt-4 h-6 w-64 rounded-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-20 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-20 rounded-full" />
      </div>
      <Skeleton className="h-40 rounded-3xl" />
      <div className="space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="h-6 w-56 rounded-xl" />
        <Skeleton className="h-4 w-72 rounded-lg" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </div>
  );
}
