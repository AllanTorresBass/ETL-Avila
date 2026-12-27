import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  body,
  linkHref,
  linkLabel,
  align = "left",
  tone = "light",
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  body?: string;
  linkHref?: string;
  linkLabel?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  id?: string;
}) {
  const centered = align === "center";
  const dark = tone === "dark";
  return (
    <div
      className={`pub-reveal flex flex-col gap-4 ${centered ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}
    >
      <div className={`space-y-3 ${centered ? "max-w-2xl" : "max-w-2xl"}`}>
        {eyebrow ? <p className="pub-eyebrow">{eyebrow}</p> : null}
        <h2 id={id} className={`pub-title text-3xl sm:text-4xl ${dark ? "text-white" : "text-[#0A2A6B]"}`}>
          {title}
        </h2>
        {body ? (
          <p className={`pub-lead text-sm sm:text-base ${dark ? "text-sky-100" : "text-slate-600"}`}>{body}</p>
        ) : null}
      </div>
      {linkHref && linkLabel ? (
        <Link
          href={linkHref}
          className={`group inline-flex shrink-0 items-center gap-2 text-sm font-medium ${dark ? "text-white" : "text-[#033CA0]"}`}
        >
          {linkLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
