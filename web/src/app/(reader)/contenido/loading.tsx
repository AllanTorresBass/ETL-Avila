import { Skeleton } from "@/components/ui/skeleton";

export default function ContenidoLoading() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <Skeleton className="h-10 w-56 rounded-xl" />
      <Skeleton className="h-10 w-full rounded-full" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
      </div>
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}
