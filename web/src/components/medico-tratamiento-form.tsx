"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { publishTratamientoAction, saveTratamientoDraftAction } from "@/app/medico/actions";
import { CITA_PLACE_LABELS, type CitaPlace } from "@/lib/cita-labels";
import type { TratamientoItemView, TratamientoOrdenView, TratamientoRoute } from "@/lib/tratamiento-orden-data";

type Line = {
  key: string;
  route: string;
  label: string;
  dose: string;
  frequency: string;
  duration: string;
  place: CitaPlace;
  notes: string;
};

function newKey(): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function fromItem(item: TratamientoItemView): Line {
  return {
    key: item.id,
    route: item.routeCode,
    label: item.label,
    dose: item.doseText ?? "",
    frequency: item.frequencyText ?? "",
    duration: item.durationText ?? "",
    place: item.place,
    notes: item.notes ?? "",
  };
}

function SubmitButtons({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap gap-2 rounded-full border border-border bg-background/90 p-2 shadow-sm backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
      <button
        type="submit"
        formAction={saveTratamientoDraftAction}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-xs font-medium text-brand disabled:opacity-50"
      >
        {pending ? "Guardando…" : "Guardar borrador"}
      </button>
      <button
        type="submit"
        formAction={publishTratamientoAction}
        disabled={disabled || pending}
        className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "Publicando…" : "Publicar"}
      </button>
    </div>
  );
}

export function MedicoTratamientoForm({
  consultCitaId,
  catalog,
  defaultPlace,
  draft,
  published,
}: {
  consultCitaId: string;
  catalog: TratamientoRoute[];
  defaultPlace: CitaPlace;
  draft: TratamientoOrdenView | null;
  published: TratamientoOrdenView[];
}) {
  const seed = draft?.items ?? [];
  const [route, setRoute] = useState(catalog[0]?.code ?? "");
  const [lines, setLines] = useState<Line[]>(() => seed.map(fromItem));
  const routeName = catalog.find((item) => item.code === route)?.name ?? route;
  const publishedLines = useMemo(
    () => published.flatMap((orden) => orden.items.filter((item) => item.status !== "cancelada" && item.status !== "borrador")),
    [published],
  );

  function addLine(partial?: Partial<Line>) {
    if (!route && !partial?.route) return;
    setLines((current) => [
      ...current,
      {
        key: newKey(),
        route: partial?.route ?? route,
        label: partial?.label ?? routeName,
        dose: partial?.dose ?? "",
        frequency: partial?.frequency ?? "",
        duration: partial?.duration ?? "",
        place: partial?.place ?? defaultPlace,
        notes: partial?.notes ?? "",
      },
    ]);
  }

  function update(key: string, patch: Partial<Line>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  if (catalog.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay vías de tratamiento en el catálogo.</p>;
  }

  return (
    <form className="space-y-4">
      <input type="hidden" name="consult_cita_id" value={consultCitaId} />
      <div className="flex flex-wrap gap-2">
        {catalog.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => setRoute(item.code)}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium ${
              route === item.code ? "bg-brand/10 text-brand" : "border border-border text-brand"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => addLine()}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium text-brand"
      >
        Agregar {routeName}
      </button>
      {publishedLines.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Repetir de esta consulta</p>
          <div className="flex flex-wrap gap-2">
            {publishedLines.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addLine(fromItem(item))}
                className="inline-flex min-h-11 items-center rounded-full bg-brand/10 px-3 text-xs font-medium text-brand"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">Agrega uno o más tratamientos.</p>
      ) : (
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={line.key} className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
              <input type="hidden" name="route" value={line.route} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  {catalog.find((item) => item.code === line.route)?.name ?? line.route}
                </p>
                <button
                  type="button"
                  onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                  className="text-xs font-medium text-brand"
                >
                  Quitar
                </button>
              </div>
              <label className="block text-xs font-medium text-muted-foreground">
                Tratamiento
                <input
                  name="label"
                  value={line.label}
                  onChange={(event) => update(line.key, { label: event.target.value })}
                  maxLength={200}
                  className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs font-medium text-muted-foreground">
                  Dosis o volumen
                  <input
                    name="dose"
                    value={line.dose}
                    onChange={(event) => update(line.key, { dose: event.target.value })}
                    maxLength={120}
                    className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                  />
                </label>
                <label className="block text-xs font-medium text-muted-foreground">
                  Frecuencia
                  <input
                    name="frequency"
                    value={line.frequency}
                    onChange={(event) => update(line.key, { frequency: event.target.value })}
                    maxLength={120}
                    className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                  />
                </label>
                <label className="block text-xs font-medium text-muted-foreground">
                  Duración
                  <input
                    name="duration"
                    value={line.duration}
                    onChange={(event) => update(line.key, { duration: event.target.value })}
                    maxLength={120}
                    className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-muted-foreground">
                Lugar
                <select
                  name="place"
                  value={line.place}
                  onChange={(event) =>
                    update(line.key, { place: event.target.value === "hogar" ? "hogar" : "consultorio" })
                  }
                  className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                >
                  <option value="consultorio">{CITA_PLACE_LABELS.consultorio}</option>
                  <option value="hogar">{CITA_PLACE_LABELS.hogar}</option>
                </select>
              </label>
              <label className="block text-xs font-medium text-muted-foreground">
                Nota, opcional
                <input
                  name="item_notes"
                  value={line.notes}
                  onChange={(event) => update(line.key, { notes: event.target.value })}
                  maxLength={500}
                  className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
      <label className="block text-xs font-medium text-muted-foreground">
        Nota de la orden, opcional
        <textarea
          name="notes"
          maxLength={500}
          rows={3}
          defaultValue={draft?.notes ?? ""}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <SubmitButtons disabled={lines.length === 0} />
    </form>
  );
}
