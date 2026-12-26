import { Skeleton } from "@/components/ui/skeleton";

export default function EstudioMesaCitaLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando cita de estudio">
      <Skeleton className="h-4 w-40 rounded-lg" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-28 rounded-lg" />
        <Skeleton className="h-9 w-64 rounded-xl" />
        <Skeleton className="h-4 w-full max-w-xl rounded-lg" />
      </div>
      <Skeleton className="h-24 rounded-3xl" />
      <div className="grid gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-16 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    </div>
  );
}
