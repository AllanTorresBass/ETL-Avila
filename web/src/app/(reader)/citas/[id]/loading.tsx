import { Skeleton } from "@/components/ui/skeleton";

export default function CitaDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando la cita">
      <Skeleton className="h-10 w-64 rounded-xl" />
      <Skeleton className="h-40 rounded-3xl" />
      <Skeleton className="h-48 rounded-3xl" />
    </div>
  );
}
