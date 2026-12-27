"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { createEstudioOrdenAction } from "@/app/medico/actions";
import type { ExamenOption, ServicioOption } from "@/lib/cita-data";

type Selected = { servicio: string; exam: string; label: string };

function itemValue(servicio: string, exam: string): string {
  return exam ? `${servicio}:${exam}` : servicio;
}

function OrdenSubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white disabled:opacity-50"
    >
      {pending ? "Guardando…" : "Pedir estudios"}
    </button>
  );
}

export function MedicoOrdenForm({
  consultCitaId,
  servicios,
  examenes,
  alreadyOrdered = [],
}: {
  consultCitaId: string;
  servicios: ServicioOption[];
  examenes: ExamenOption[];
  alreadyOrdered?: { servicio: string; exam: string }[];
}) {
  const [servicio, setServicio] = useState(servicios[0]?.code ?? "");
  const [selected, setSelected] = useState<Selected[]>([]);
  const exams = useMemo(
    () => examenes.filter((item) => item.servicio === servicio),
    [examenes, servicio],
  );
  const servicioLabel = servicios.find((item) => item.code === servicio)?.label ?? servicio;
  const ordered = useMemo(
    () => new Set(alreadyOrdered.map((item) => itemValue(item.servicio, item.exam))),
    [alreadyOrdered],
  );

  function isOrdered(exam: string): boolean {
    return ordered.has(itemValue(servicio, exam));
  }

  function toggle(next: Selected) {
    if (ordered.has(itemValue(next.servicio, next.exam))) return;
    setSelected((current) => {
      const exists = current.some((item) => item.servicio === next.servicio && item.exam === next.exam);
      return exists
        ? current.filter((item) => !(item.servicio === next.servicio && item.exam === next.exam))
        : [...current, next];
    });
  }

  function isOn(exam: string): boolean {
    return selected.some((item) => item.servicio === servicio && item.exam === exam);
  }

  return (
    <form action={createEstudioOrdenAction} className="space-y-4">
      <input type="hidden" name="consult_cita_id" value={consultCitaId} />
      {selected.map((item) => (
        <input key={itemValue(item.servicio, item.exam)} type="hidden" name="item" value={itemValue(item.servicio, item.exam)} />
      ))}
      <div className="flex flex-wrap gap-2">
        {servicios.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => setServicio(item.code)}
            className={`rounded-full px-4 py-2 text-xs font-medium ${
              servicio === item.code ? "bg-brand/10 text-brand" : "border border-border text-brand"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {servicio ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">{servicioLabel}</legend>
          <label className="flex min-h-11 items-center gap-2 rounded-2xl border border-border px-4 text-sm">
            <input
              type="checkbox"
              checked={isOn("") || isOrdered("")}
              disabled={isOrdered("")}
              onChange={() => toggle({ servicio, exam: "", label: servicioLabel })}
            />
            Solo el servicio
            {isOrdered("") ? <span className="text-xs text-muted-foreground">Ya pedido</span> : null}
          </label>
          {exams.map((exam) => (
            <label
              key={exam.code}
              className={`flex min-h-11 items-center gap-2 rounded-2xl border border-border px-4 text-sm ${exam.level === 2 ? "ml-4" : ""}`}
            >
              <input
                type="checkbox"
                checked={isOn(exam.code) || isOrdered(exam.code)}
                disabled={isOrdered(exam.code)}
                onChange={() =>
                  toggle({
                    servicio,
                    exam: exam.code,
                    label: `${servicioLabel} · ${exam.label}`,
                  })
                }
              />
              {exam.label}
              {isOrdered(exam.code) ? <span className="text-xs text-muted-foreground">Ya pedido</span> : null}
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="text-sm text-muted-foreground">No hay servicios de estudio en el catálogo.</p>
      )}
      {selected.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {selected.map((item) => (
            <li key={itemValue(item.servicio, item.exam)}>
              <button
                type="button"
                onClick={() => toggle(item)}
                className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand"
              >
                {item.label} ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Elige uno o más estudios.</p>
      )}
      <label className="block text-xs font-medium text-muted-foreground">
        Nota, opcional
        <textarea
          name="notes"
          maxLength={500}
          rows={3}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <OrdenSubmitButton disabled={selected.length === 0} />
    </form>
  );
}
