import { Skeleton } from "@/components/ui/skeleton";

export default function MedicoDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando médico">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40 rounded-lg" />
        <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
      </div>
      <Skeleton className="h-11 w-full rounded-none" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    </div>
  );
}
