import type { Destination } from "@/lib/navigation";
import { navBadgeLabel } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export interface NavBadgeProps {
  count: number;
  className?: string;
}

export function NavBadge({ count, className }: NavBadgeProps) {
  const label = navBadgeLabel(count);
  if (!label) return null;
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand/15 px-1.5 text-[11px] font-semibold tabular-nums text-brand",
        className,
      )}
    >
      {label}
    </span>
  );
}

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
  badge?: number;
  className?: string;
}

export function DestinationRow({ item, active, compact, badge = 0, className }: DestinationRowProps) {
  return (
    <>
      <IconTile item={item} active={active} />
      <span className={cn("min-w-0 flex-1", className)}>
        <span className={cn("block text-sm", active ? "font-semibold text-brand" : "font-medium text-foreground")}>
          {item.label}
        </span>
        {compact ? null : <span className="block text-xs text-muted-foreground">{item.hint}</span>}
      </span>
      <NavBadge count={badge} />
    </>
  );
}
