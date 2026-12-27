import { Skeleton } from "@/components/ui/skeleton";

export default function MedicoLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando el portal">
      <Skeleton className="h-28 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
      </div>
      <Skeleton className="h-12 rounded-full" />
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}
