import Link from "next/link";

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint: string;
  /** One clear next step, e.g. clearing filters. */
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-sm sm:p-10">
      <p className="text-base font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-pretty text-muted-foreground">{hint}</p>
      {action ? (
        <Link
          href={action.href}
          className="mt-5 inline-flex min-h-11 items-center rounded-full border border-border bg-background px-6 text-sm font-medium text-brand hover:bg-secondary"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
