import type { Destination } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export interface IconTileProps {
  item: Destination;
  active?: boolean;
  className?: string;
  iconClassName?: string;
}

export function IconTile({ item, active, className, iconClassName }: IconTileProps) {
  const Icon = item.icon;
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl",
        active ? "bg-brand/15 text-brand" : "bg-secondary text-brand",
        className,
      )}
    >
      <Icon className={cn("size-4", iconClassName)} aria-hidden="true" />
    </span>
  );
}

export interface DestinationRowProps {
  item: Destination;
  active: boolean;
  /** Hide the one-line hint (icon rail / compact rows). */
  compact?: boolean;
  className?: string;
}

export function DestinationRow({ item, active, compact, className }: DestinationRowProps) {
  return (
    <>
      <IconTile item={item} active={active} />
      <span className={cn("min-w-0 flex-1", className)}>
        <span className={cn("block text-sm font-medium", active ? "text-brand" : "text-foreground")}>
          {item.label}
        </span>
        {compact ? null : <span className="block text-xs text-muted-foreground">{item.hint}</span>}
      </span>
    </>
  );
}
