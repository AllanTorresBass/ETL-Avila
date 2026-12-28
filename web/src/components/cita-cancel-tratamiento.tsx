"use client";

import { useState } from "react";

export interface CitaCancelTratamientoProps {
  itemId: string;
  consultCitaId: string;
  returnTo: string;
  moveAction: (formData: FormData) => Promise<void>;
}

export function CitaCancelTratamiento({
  itemId,
  consultCitaId,
  returnTo,
  moveAction,
}: CitaCancelTratamientoProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand"
      >
        Cancelar
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirmar cancelación">
      <p className="text-xs text-muted-foreground">¿Cancelar este tratamiento?</p>
      <form action={moveAction}>
        <input type="hidden" name="item_id" value={itemId} />
        <input type="hidden" name="consult_cita_id" value={consultCitaId} />
        <input type="hidden" name="status" value="cancelada" />
        <input type="hidden" name="return_to" value={returnTo} />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-full border border-danger/30 bg-danger-soft px-4 text-xs font-medium text-danger"
        >
          Sí, cancelar
        </button>
      </form>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand"
      >
        No
      </button>
    </div>
  );
}
