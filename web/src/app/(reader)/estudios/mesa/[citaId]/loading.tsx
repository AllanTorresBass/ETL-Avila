import { Skeleton } from "@/components/ui/skeleton";

export default function EstudioMesaCitaLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando cita de estudio">
      <Skeleton className="h-9 w-56 rounded-xl" />
      <Skeleton className="h-32 rounded-3xl" />
      <Skeleton className="h-48 rounded-3xl" />
    </div>
  );
}
