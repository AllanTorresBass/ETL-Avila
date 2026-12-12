import { cn } from "@/lib/utils";

/** Shows the profile photo, or the initials when there is none. Decorative: the name is always next to it. */
export function UserAvatar({
  src,
  initials,
  className,
}: {
  src: string | null;
  initials: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground",
        className,
      )}
    >
      {src ? (
        // Served by an authenticated route from a private store, so next/image's optimizer cannot fetch it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}
