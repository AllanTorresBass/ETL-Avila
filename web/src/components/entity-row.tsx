import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type EntityRowBadge = string | { label: string; className?: string };

export interface EntityRowProps {
  href?: string;
  title: string;
  meta?: string;
  badges?: EntityRowBadge[];
  trailing?: ReactNode;
  leading?: ReactNode;
  className?: string;
}

function badgeLabel(badge: EntityRowBadge): string {
  return typeof badge === "string" ? badge : badge.label;
}

function badgeClass(badge: EntityRowBadge): string {
  return typeof badge === "string" ? "rounded-full bg-brand/10 text-brand" : cn("rounded-full", badge.className);
}

export function EntityRow({ href, title, meta, badges, trailing, leading, className }: EntityRowProps) {
  const body = (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-sm transition hover:border-brand/40 hover:shadow-md",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {leading ? <div className="shrink-0">{leading}</div> : null}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-medium ${href ? "text-brand" : "text-foreground"}`}>{title}</span>
            {badges?.map((badge) => (
              <Badge key={badgeLabel(badge)} variant="secondary" className={badgeClass(badge)}>
                {badgeLabel(badge)}
              </Badge>
            ))}
          </div>
          {meta ? <div className="text-xs text-muted-foreground">{meta}</div> : null}
        </div>
      </div>
      {trailing ? <div className="text-xs text-muted-foreground">{trailing}</div> : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {body}
      </Link>
    );
  }
  return body;
}
