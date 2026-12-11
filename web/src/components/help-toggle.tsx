"use client";

import { useSyncExternalStore } from "react";
import { Lightbulb, LightbulbOff } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "help";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot() {
  return document.documentElement.dataset.help !== "off";
}

function getServerSnapshot() {
  return true;
}

function setHelpVisible(visible: boolean) {
  const root = document.documentElement;
  if (visible) root.removeAttribute("data-help");
  else root.setAttribute("data-help", "off");
  try {
    localStorage.setItem(STORAGE_KEY, visible ? "on" : "off");
  } catch {
    // Storage can be blocked; the choice then only lasts for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** Shows or hides every "En palabras simples" note and glossary. The CSS rule lives in globals.css. */
export function HelpToggle() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const label = visible ? "Ocultar notas de ayuda" : "Mostrar notas de ayuda";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="rounded-full xl:w-auto xl:px-3"
      aria-label={label}
      title={label}
      onClick={() => setHelpVisible(!visible)}
    >
      {visible ? (
        <Lightbulb className="h-4 w-4 text-brand" aria-hidden="true" />
      ) : (
        <LightbulbOff className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      )}
      <span aria-hidden="true" className="hidden text-sm xl:inline">
        Ayuda
      </span>
    </Button>
  );
}
