"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

export interface AfterHydrationProps {
  children: ReactNode;
  placeholderClassName: string;
}

// Password managers inject nodes next to inputs before React hydrates, which
// breaks hydration. Rendering the input only after hydration gives the
// extension nothing to inject into until React already owns the DOM.
export function AfterHydration({ children, placeholderClassName }: AfterHydrationProps) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!hydrated) {
    return <div className={placeholderClassName} aria-hidden="true" />;
  }
  return <>{children}</>;
}
