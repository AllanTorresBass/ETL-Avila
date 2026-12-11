import { HelpNote } from "@/components/help-note";

export function PageHeader({
  eyebrow,
  title,
  description,
  badges,
  help,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  badges?: { label: string; className?: string }[];
  /** Plain-language explanation of what this page is for and how to use it. */
  help?: React.ReactNode;
}) {
  return (
    <div>
      {eyebrow ? <p className="text-sm font-medium text-brand">{eyebrow}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        {badges?.map((badge) => (
          <span
            key={badge.label}
            className={
              badge.className ||
              "rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand"
            }
          >
            {badge.label}
          </span>
        ))}
      </div>
      {description ? (
        <p className="mt-2 max-w-2xl text-base text-pretty text-muted-foreground">{description}</p>
      ) : null}
      {help ? <HelpNote className="mt-4 max-w-2xl">{help}</HelpNote> : null}
    </div>
  );
}
