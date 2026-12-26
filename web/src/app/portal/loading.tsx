import { Skeleton } from "@/components/ui/skeleton";

export default function PortalLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando tu portal">
      <div className="grid gap-6 rounded-[2rem] bg-hero p-6 sm:p-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="h-14 w-48 rounded-2xl bg-hero-foreground/15" />
          <Skeleton className="h-8 w-64 rounded-xl bg-hero-foreground/15" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-36 rounded-full bg-hero-foreground/15" />
            <Skeleton className="h-8 w-28 rounded-full bg-hero-foreground/15" />
          </div>
        </div>
        <Skeleton className="h-44 rounded-3xl bg-hero-foreground/15" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}
