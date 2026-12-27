"use client";

import { useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { publishEstudioOrdenAction, saveEstudioDraftAction } from "@/app/medico/actions";
import type { ExamenOption, ServicioOption } from "@/lib/cita-data";
import type { OrdenView } from "@/lib/estudio-orden-data";
import { foldPersonQuery } from "@/lib/person-fold";

type Selected = { servicio: string; exam: string; label: string };

type Leaf = Selected & { search: string; display: string };

type Group = {
  code: string;
  label: string;
  leaves: Leaf[];
};

type ServiceBlock = {
  code: string;
  label: string;
  groups: Group[];
  ungrouped: Leaf[];
  hasChildren: boolean;
};

function itemValue(servicio: string, exam: string): string {
  return exam ? `${servicio}:${exam}` : servicio;
}

function queryTokens(query: string): string[] {
  const folded = foldPersonQuery(query);
  return folded ? folded.split(" ") : [];
}

function matchesTokens(text: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const folded = foldPersonQuery(text);
  return tokens.every((token) => folded.includes(token));
}

function serviceLeaves(service: ServiceBlock): Leaf[] {
  return [...service.groups.flatMap((group) => group.leaves), ...service.ungrouped];
}

function withoutService(current: Selected[], servicio: string): Selected[] {
  return current.filter((item) => item.servicio !== servicio);
}

function announceCount(count: number): string {
  if (count === 0) return "0 estudios elegidos.";
  if (count === 1) return "1 estudio elegido.";
  return `${count} estudios elegidos.`;
}

function leaf(servicio: ServicioOption, exam: string, examLabel: string, groupLabel = ""): Leaf {
  const label = exam ? `${servicio.label} · ${examLabel}` : servicio.label;
  return {
    servicio: servicio.code,
    exam,
    label,
    display: exam ? examLabel : servicio.label,
    search: `${servicio.label} ${groupLabel} ${examLabel}`.trim(),
  };
}

function buildCatalog(servicios: ServicioOption[], examenes: ExamenOption[]): ServiceBlock[] {
  return servicios.map((servicio) => {
    const rows = examenes.filter((item) => item.servicio === servicio.code);
    const childrenByParent = new Map<string, ExamenOption[]>();
    for (const row of rows) {
      if (row.level !== 2 || !row.parentCode) continue;
      const list = childrenByParent.get(row.parentCode) ?? [];
      list.push(row);
      childrenByParent.set(row.parentCode, list);
    }

    const groups: Group[] = [];
    const ungrouped: Leaf[] = [];
    const groupedParents = new Set<string>();

    for (const row of rows) {
      if (row.level !== 1) continue;
      const children = childrenByParent.get(row.code) ?? [];
      if (children.length > 0) {
        groupedParents.add(row.code);
        groups.push({
          code: row.code,
          label: row.label,
          leaves: children.map((child) => leaf(servicio, child.code, child.label, row.label)),
        });
      } else {
        ungrouped.push(leaf(servicio, row.code, row.label));
      }
    }

    for (const row of rows) {
      if (row.level !== 2) continue;
      if (row.parentCode && groupedParents.has(row.parentCode)) continue;
      ungrouped.push(leaf(servicio, row.code, row.label));
    }

    return {
      code: servicio.code,
      label: servicio.label,
      groups,
      ungrouped,
      hasChildren: groups.length > 0 || ungrouped.length > 0,
    };
  });
}

function filterCatalog(
  catalog: ServiceBlock[],
  query: string,
  serviceCode: string,
): { blocks: ServiceBlock[]; matchCount: number } {
  const tokens = queryTokens(query);
  const blocks: ServiceBlock[] = [];
  let matchCount = 0;

  for (const service of catalog) {
    if (serviceCode && service.code !== serviceCode) continue;
    const serviceHit = matchesTokens(service.label, tokens);
    if (!service.hasChildren) {
      if (tokens.length > 0 && !serviceHit) continue;
      matchCount += 1;
      blocks.push({ ...service, groups: [], ungrouped: [] });
      continue;
    }
    const groups = service.groups.flatMap((group) => {
      const groupHit = serviceHit || matchesTokens(group.label, tokens);
      const leaves = group.leaves.filter(
        (item) => groupHit || matchesTokens(item.search, tokens) || matchesTokens(item.label, tokens),
      );
      return leaves.length > 0 ? [{ ...group, leaves }] : [];
    });
    const ungrouped = service.ungrouped.filter(
      (item) => serviceHit || matchesTokens(item.search, tokens) || matchesTokens(item.label, tokens),
    );
    const showWhole = tokens.length === 0 || serviceHit;
    const leafCount = groups.reduce((sum, group) => sum + group.leaves.length, 0) + ungrouped.length;
    if (leafCount === 0 && !showWhole) continue;
    matchCount += leafCount + (showWhole ? 1 : 0);
    blocks.push({ ...service, groups, ungrouped });
  }

  return { blocks, matchCount };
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

function StudyRow({
  item,
  checked,
  taken,
  onToggle,
}: {
  item: Selected & { display?: string };
  checked: boolean;
  taken: boolean;
  onToggle: (item: Selected) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2 rounded-2xl border border-border px-4 text-sm">
      <input
        type="checkbox"
        checked={checked || taken}
        disabled={taken}
        onChange={() => onToggle(item)}
      />
      <span className="min-w-0 flex-1">{item.display ?? item.label}</span>
      {taken ? <span className="text-xs text-muted-foreground">Ya pedido</span> : null}
    </label>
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
  const catalog = useMemo(() => buildCatalog(servicios, examenes), [servicios, examenes]);
  const ordered = useMemo(
    () => new Set(alreadyOrdered.map((item) => itemValue(item.servicio, item.exam))),
    [alreadyOrdered],
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [serviceCode, setServiceCode] = useState("");
  const [selected, setSelected] = useState<Selected[]>(() =>
    (draft?.items ?? []).flatMap((item) =>
      item.status === "cancelada"
        ? []
        : [{ servicio: item.estudioTipoCode, exam: item.examCode ?? "", label: item.studyLabel }],
    ),
  );
  const [announce, setAnnounce] = useState("");

  const { blocks, matchCount } = useMemo(
    () => filterCatalog(catalog, query, serviceCode),
    [catalog, query, serviceCode],
  );

  function toggle(next: Selected) {
    if (ordered.has(itemValue(next.servicio, next.exam))) return;
    const service = catalog.find((item) => item.code === next.servicio);
    setSelected((current) => {
      const wholeOn = current.some((item) => item.servicio === next.servicio && item.exam === "");
      let updated = current;

      if (!next.exam) {
        updated = wholeOn
          ? withoutService(current, next.servicio)
          : [...withoutService(current, next.servicio), next];
      } else if (wholeOn && service) {
        const remaining = serviceLeaves(service)
          .filter((leaf) => leaf.exam !== next.exam && !ordered.has(itemValue(leaf.servicio, leaf.exam)))
          .map((leaf) => ({ servicio: leaf.servicio, exam: leaf.exam, label: leaf.label }));
        updated = [...withoutService(current, next.servicio), ...remaining];
      } else {
        const exists = current.some((item) => item.servicio === next.servicio && item.exam === next.exam);
        updated = exists
          ? current.filter((item) => !(item.servicio === next.servicio && item.exam === next.exam))
          : [...current, next];
        if (service?.hasChildren && !ordered.has(itemValue(next.servicio, ""))) {
          const leaves = serviceLeaves(service);
          const allOpen = leaves.length > 0 && leaves.every((leaf) => !ordered.has(itemValue(leaf.servicio, leaf.exam)));
          const allOn = allOpen && leaves.every((leaf) =>
            updated.some((item) => item.servicio === leaf.servicio && item.exam === leaf.exam),
          );
          if (allOn) {
            updated = [
              ...withoutService(updated, next.servicio),
              { servicio: service.code, exam: "", label: service.label },
            ];
          }
        }
      }

      setAnnounce(announceCount(updated.length));
      return updated;
    });
  }

  function isOn(servicio: string, exam: string): boolean {
    return selected.some((item) => item.servicio === servicio && item.exam === exam);
  }

  function isLeafOn(servicio: string, exam: string): boolean {
    return isOn(servicio, "") || isOn(servicio, exam);
  }

  if (servicios.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay servicios de estudio en el catálogo.</p>;
  }

  const tokens = queryTokens(query);

  return (
    <form className="space-y-4 pb-20 sm:pb-0">
      <input type="hidden" name="consult_cita_id" value={consultCitaId} />
      {selected.map((item) => (
        <input key={itemValue(item.servicio, item.exam)} type="hidden" name="item" value={itemValue(item.servicio, item.exam)} />
      ))}

      <label className="block text-xs font-medium text-muted-foreground">
        Buscar estudio
        <span className="relative mt-1 block">
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre del servicio o del examen"
            className="block w-full rounded-xl border border-border bg-card px-4 py-2.5 pr-20 text-sm text-foreground"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              className="absolute inset-y-0 right-2 my-auto inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium text-brand"
            >
              Borrar
            </button>
          ) : null}
        </span>
      </label>

      <div className="sticky top-[15.25rem] z-10 max-h-36 space-y-2 overflow-y-auto bg-card py-2">
        {selected.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {selected.map((item) => (
              <li key={itemValue(item.servicio, item.exam)}>
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  className="inline-flex min-h-11 items-center rounded-full bg-brand/10 px-3 text-xs font-medium text-brand"
                >
                  {item.label} ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Elige uno o más estudios.</p>
        )}
        <p className="sr-only" role="status">
          {announce}
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Filtrar por servicio">
        <button
          type="button"
          onClick={() => setServiceCode("")}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-xs font-medium ${
            serviceCode === "" ? "bg-[#033CA0] text-white" : "border border-border text-brand"
          }`}
        >
          Todos
        </button>
        {servicios.map((servicio) => (
          <button
            key={servicio.code}
            type="button"
            onClick={() => setServiceCode(servicio.code)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-xs font-medium ${
              serviceCode === servicio.code ? "bg-[#033CA0] text-white" : "border border-border text-brand"
            }`}
          >
            {servicio.label}
          </button>
        ))}
      </div>

      <p className="text-xs font-medium text-muted-foreground">
        {matchCount === 1 ? "1 estudio" : `${matchCount} estudios`}
      </p>

      {blocks.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ningún estudio coincide con esa búsqueda.</p>
      ) : (
        <div className="space-y-5">
          {blocks.map((service) => {
            const whole: Selected = { servicio: service.code, exam: "", label: service.label };
            const showWhole = service.hasChildren && (tokens.length === 0 || matchesTokens(service.label, tokens));
            return (
              <section key={service.code} className="space-y-3">
                <h3 className="text-sm font-medium text-foreground">{service.label}</h3>
                {showWhole ? (
                  ordered.has(itemValue(service.code, "")) ? (
                    <p className="flex min-h-11 items-center rounded-2xl border border-border px-4 text-sm text-muted-foreground">
                      Pedir {service.label} completo · Ya pedido
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggle(whole)}
                      className={`inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium ${
                        isOn(service.code, "") ? "bg-[#033CA0] text-white" : "border border-border text-brand"
                      }`}
                    >
                      {isOn(service.code, "") ? `${service.label} completo ×` : `Pedir ${service.label} completo`}
                    </button>
                  )
                ) : null}
                {!service.hasChildren ? (
                  <StudyRow
                    item={whole}
                    checked={isOn(service.code, "")}
                    taken={ordered.has(itemValue(service.code, ""))}
                    onToggle={toggle}
                  />
                ) : null}
                {service.groups.map((group) => (
                  <div key={group.code} className="space-y-2">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{group.label}</p>
                    <ul className="space-y-2">
                      {group.leaves.map((item) => (
                        <li key={itemValue(item.servicio, item.exam)}>
                          <StudyRow
                            item={item}
                            checked={isLeafOn(item.servicio, item.exam)}
                            taken={ordered.has(itemValue(item.servicio, item.exam))}
                            onToggle={toggle}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {service.ungrouped.length > 0 ? (
                  <ul className="space-y-2">
                    {service.ungrouped.map((item) => (
                      <li key={itemValue(item.servicio, item.exam)}>
                        <StudyRow
                          item={item}
                          checked={isLeafOn(item.servicio, item.exam)}
                          taken={ordered.has(itemValue(item.servicio, item.exam))}
                          onToggle={toggle}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            );
          })}
        </div>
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
