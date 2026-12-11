import { ChevronDown, Lightbulb } from "lucide-react";

/** Short, plain-language explanation shown at the top of a dashboard section. */
export function HelpNote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      data-help-note
      className={`flex items-start gap-3 rounded-2xl border border-border bg-muted/60 px-4 py-3 ${className}`}
    >
      <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
      <p className="text-sm text-pretty text-muted-foreground">
        <span className="font-medium text-foreground">En palabras simples: </span>
        {children}
      </p>
    </div>
  );
}

export type GlossaryEntry = { term: string; meaning: string };

/** Collapsible list of terms used on a dashboard. Native details/summary, so it works without JavaScript. */
export function Glossary({ entries }: { entries: GlossaryEntry[] }) {
  return (
    <details data-help-note className="group rounded-2xl border border-border bg-card shadow-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-2 text-sm font-medium text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-2">
          <Lightbulb aria-hidden="true" className="size-4 text-brand" />
          ¿Qué significan estos términos?
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <dl className="grid gap-x-8 gap-y-3 border-t border-border px-4 py-4 text-sm sm:grid-cols-2">
        {entries.map((entry) => (
          <div key={entry.term}>
            <dt className="font-medium text-foreground">{entry.term}</dt>
            <dd className="mt-0.5 text-pretty text-muted-foreground">{entry.meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
