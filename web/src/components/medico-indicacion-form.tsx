"use client";

import { useFormStatus } from "react-dom";
import { publishIndicacionAction, saveIndicacionDraftAction } from "@/app/medico/actions";
import type { IndicacionView } from "@/lib/consult-care-data";

const CHIPS = [
  { id: "reposo", label: "Reposo", field: "body" as const, text: "Reposo relativo en casa." },
  { id: "hidratacion", label: "Hidratación oral", field: "body" as const, text: "Hidratación oral frecuente." },
  { id: "alarma", label: "Signos de alarma", field: "warning" as const, text: "Consultar de inmediato si hay dificultad para respirar, dolor intenso o fiebre persistente." },
  { id: "control", label: "Control en consulta", field: "follow" as const, text: "Control en consulta según evolución." },
];

function SubmitButtons() {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap gap-2 rounded-full border border-border bg-background/90 p-2 shadow-sm backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
      <button
        type="submit"
        formAction={saveIndicacionDraftAction}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-xs font-medium text-brand disabled:opacity-50"
      >
        {pending ? "Guardando…" : "Guardar borrador"}
      </button>
      <button
        type="submit"
        formAction={publishIndicacionAction}
        disabled={pending}
        className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "Publicando…" : "Publicar"}
      </button>
    </div>
  );
}

function appendField(id: string, text: string) {
  const field = document.getElementById(id);
  if (!(field instanceof HTMLTextAreaElement)) return;
  const next = field.value.trim() ? `${field.value.trim()}\n${text}` : text;
  field.value = next;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

export function MedicoIndicacionForm({
  consultCitaId,
  draft,
  published,
}: {
  consultCitaId: string;
  draft: IndicacionView | null;
  published: IndicacionView | null;
}) {
  const seed = draft ?? published;
  return (
    <form className="space-y-4">
      <input type="hidden" name="consult_cita_id" value={consultCitaId} />
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() =>
              appendField(
                chip.field === "body" ? "indicacion-body" : chip.field === "warning" ? "indicacion-warning" : "indicacion-follow",
                chip.text,
              )
            }
            className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand"
          >
            {chip.label}
          </button>
        ))}
      </div>
      <label className="block text-xs font-medium text-muted-foreground">
        Indicaciones para el paciente
        <textarea
          id="indicacion-body"
          name="body"
          maxLength={4000}
          rows={6}
          defaultValue={seed?.body ?? ""}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <label className="block text-xs font-medium text-muted-foreground">
        Signos de alarma, opcional
        <textarea
          id="indicacion-warning"
          name="warning_signs"
          maxLength={2000}
          rows={3}
          defaultValue={seed?.warningSigns ?? ""}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <label className="block text-xs font-medium text-muted-foreground">
        Seguimiento, opcional
        <textarea
          id="indicacion-follow"
          name="follow_up"
          maxLength={2000}
          rows={3}
          defaultValue={seed?.followUp ?? ""}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <SubmitButtons />
    </form>
  );
}
