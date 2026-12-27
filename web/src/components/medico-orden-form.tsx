"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { publishEstudioOrdenAction, saveEstudioDraftAction } from "@/app/medico/actions";
import type { ExamenOption, ServicioOption } from "@/lib/cita-data";
import type { OrdenView } from "@/lib/estudio-orden-data";

type Selected = { servicio: string; exam: string; label: string };

type CatalogRow = Selected & { search: string };

function itemValue(servicio: string, exam: string): string {
  return exam ? `${servicio}:${exam}` : servicio;
}

function SubmitButtons({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap gap-2 rounded-full border border-border bg-background/90 p-2 shadow-sm backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
      <button
        type="submit"
        formAction={saveEstudioDraftAction}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-xs font-medium text-brand disabled:opacity-50"
      >
        {pending ? "Guardando…" : "Guardar borrador"}
      </button>
      <button
        type="submit"
        formAction={publishEstudioOrdenAction}
        disabled={disabled || pending}
        className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "Publicando…" : "Publicar"}
      </button>
    </div>
  );
}

export function MedicoOrdenForm({
  consultCitaId,
  servicios,
  examenes,
  alreadyOrdered = [],
  draft = null,
}: {
  consultCitaId: string;
  servicios: ServicioOption[];
  examenes: ExamenOption[];
  alreadyOrdered?: { servicio: string; exam: string }[];
  draft?: OrdenView | null;
}) {
  const catalog = useMemo<CatalogRow[]>(() => {
    const rows: CatalogRow[] = [];
    for (const servicio of servicios) {
      rows.push({
        servicio: servicio.code,
        exam: "",
        label: servicio.label,
        search: servicio.label.toLocaleLowerCase("es"),
      });
      for (const exam of examenes.filter((item) => item.servicio === servicio.code)) {
        rows.push({
          servicio: servicio.code,
          exam: exam.code,
          label: `${servicio.label} · ${exam.label}`,
          search: `${servicio.label} ${exam.label}`.toLocaleLowerCase("es"),
        });
      }
    }
    return rows;
  }, [servicios, examenes]);

  const ordered = useMemo(
    () => new Set(alreadyOrdered.map((item) => itemValue(item.servicio, item.exam))),
    [alreadyOrdered],
  );
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected[]>(() =>
    (draft?.items ?? []).flatMap((item) =>
      item.status === "cancelada"
        ? []
        : [{ servicio: item.estudioTipoCode, exam: item.examCode ?? "", label: item.studyLabel }],
    ),
  );

  const visible = catalog.filter((row) => {
    if (!query.trim()) return true;
    return row.search.includes(query.trim().toLocaleLowerCase("es"));
  });

  function toggle(next: Selected) {
    if (ordered.has(itemValue(next.servicio, next.exam))) return;
    setSelected((current) => {
      const exists = current.some((item) => item.servicio === next.servicio && item.exam === next.exam);
      return exists
        ? current.filter((item) => !(item.servicio === next.servicio && item.exam === next.exam))
        : [...current, next];
    });
  }

  function isOn(servicio: string, exam: string): boolean {
    return selected.some((item) => item.servicio === servicio && item.exam === exam);
  }

  if (servicios.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay servicios de estudio en el catálogo.</p>;
  }

  return (
    <form className="space-y-4">
      <input type="hidden" name="consult_cita_id" value={consultCitaId} />
      {selected.map((item) => (
        <input key={itemValue(item.servicio, item.exam)} type="hidden" name="item" value={itemValue(item.servicio, item.exam)} />
      ))}
      <label className="block text-xs font-medium text-muted-foreground">
        Buscar estudio
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre del servicio o del examen"
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {visible.map((row) => {
          const taken = ordered.has(itemValue(row.servicio, row.exam));
          return (
            <li key={itemValue(row.servicio, row.exam)}>
              <label className="flex min-h-11 items-center gap-2 rounded-2xl border border-border px-4 text-sm">
                <input
                  type="checkbox"
                  checked={isOn(row.servicio, row.exam) || taken}
                  disabled={taken}
                  onChange={() => toggle(row)}
                />
                {row.label}
                {taken ? <span className="text-xs text-muted-foreground">Ya pedido</span> : null}
              </label>
            </li>
          );
        })}
      </ul>
      {visible.length === 0 ? <p className="text-sm text-muted-foreground">Ningún estudio coincide con esa búsqueda.</p> : null}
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
          defaultValue={draft?.notes ?? ""}
          className="mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground"
        />
      </label>
      <SubmitButtons disabled={selected.length === 0} />
    </form>
  );
}
