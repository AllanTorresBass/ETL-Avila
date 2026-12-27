"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Clock, MapPin, UserRound } from "lucide-react";
import { cancelEstudioItemAction, cancelTratamientoItemAction } from "@/app/medico/actions";
import { MedicoIndicacionForm } from "@/components/medico-indicacion-form";
import { MedicoOrdenForm } from "@/components/medico-orden-form";
import { MedicoOrdenList } from "@/components/medico-orden-list";
import { MedicoTratamientoForm } from "@/components/medico-tratamiento-form";
import { SectionCard } from "@/components/section-card";
import { TratamientoReadList } from "@/components/consult-care-read";
import type { CitaAssigneeCatalog } from "@/lib/cita-data";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, CITA_STATUS_TONES } from "@/lib/cita-labels";
import type { ConsultCareWorkspace } from "@/lib/consult-care-data";
import { formatDateEs } from "@/lib/format-shared";

const SECTIONS = [
  { id: "indicaciones", label: "Indicaciones" },
  { id: "tratamientos", label: "Tratamientos" },
  { id: "estudios", label: "Estudios" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSectionId(value: string | null): value is SectionId {
  return value === "indicaciones" || value === "tratamientos" || value === "estudios";
}

export function MedicoConsultWorkspace({
  workspace,
  catalog,
  impersonating,
}: {
  workspace: ConsultCareWorkspace;
  catalog: CitaAssigneeCatalog | null;
  impersonating: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const { cita } = workspace;
  const defaultSection: SectionId =
    workspace.estudiosPublished.length > 0 || workspace.estudioDraft ? "estudios" : "indicaciones";
  const querySection = searchParams.get("seccion");
  const [section, setSection] = useState<SectionId>(isSectionId(querySection) ? querySection : defaultSection);

  const counts = useMemo(
    () => ({
      indicaciones: workspace.indicacionPublished ? 1 : 0,
      tratamientos: workspace.tratamientosPublished.reduce(
        (sum, orden) => sum + orden.items.filter((item) => item.status !== "cancelada").length,
        0,
      ),
      estudios: workspace.estudiosPublished.reduce((sum, orden) => sum + orden.items.length, 0),
    }),
    [workspace],
  );
  const drafts = {
    indicaciones: Boolean(workspace.indicacionDraft),
    tratamientos: Boolean(workspace.tratamientoDraft),
    estudios: Boolean(workspace.estudioDraft),
  };

  const alreadyOrdered = workspace.estudiosPublished.flatMap((orden) =>
    orden.items.flatMap((item) =>
      item.status === "cancelada" || item.citaStatus === "cancelada"
        ? []
        : [{ servicio: item.estudioTipoCode, exam: item.examCode ?? "" }],
    ),
  );

  const onSelect = useCallback(
    (next: SectionId) => {
      setSection(next);
      const params = new URLSearchParams(searchParams.toString());
      params.set("seccion", next);
      params.delete("ok");
      params.delete("error");
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [pathname, router, searchParams, startTransition],
  );

  return (
    <div className="space-y-5">
      <div className="sticky top-4 z-20 space-y-3">
        <article className="rounded-3xl border border-border bg-card/95 p-4 shadow-sm backdrop-blur sm:p-5">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Consulta</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight first-letter:uppercase">{cita.person_name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 first-letter:uppercase">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {formatDateEs(cita.day_label)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="size-3.5" aria-hidden="true" />
              {cita.time_label} a {cita.end_label}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" />
              {CITA_PLACE_LABELS[cita.place]}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${CITA_STATUS_TONES[cita.status]}`}>
              {CITA_STATUS_LABELS[cita.status]}
            </span>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {counts.indicaciones} indicación · {counts.tratamientos} tratamientos · {counts.estudios} estudios
            </span>
          </div>
        </article>

        <div
          role="tablist"
          aria-label="Secciones de la consulta"
          className="flex gap-1 overflow-x-auto rounded-full border border-border bg-muted p-1"
        >
        {SECTIONS.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={`tab-${item.id}`}
              aria-controls={`panel-${item.id}`}
              onClick={() => onSelect(item.id)}
              className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-xs font-medium ${
                active ? "bg-card text-foreground shadow-sm" : "text-brand"
              }`}
            >
              {item.label}
              {counts[item.id] > 0 ? <span className="tabular-nums text-muted-foreground">{counts[item.id]}</span> : null}
              {drafts[item.id] ? (
                <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">Borrador</span>
              ) : null}
            </button>
          );
        })}
        </div>
      </div>

      <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <UserRound className="size-3.5" aria-hidden="true" />
              Paciente
            </dt>
            <dd className="mt-1 font-medium">{cita.person_name}</dd>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              Fecha
            </dt>
            <dd className="mt-1 font-medium first-letter:uppercase">{formatDateEs(cita.day_label)}</dd>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <Clock className="size-3.5" aria-hidden="true" />
              Horario
            </dt>
            <dd className="mt-1 font-medium tabular-nums">
              {cita.time_label} a {cita.end_label}
            </dd>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <MapPin className="size-3.5" aria-hidden="true" />
              Lugar
            </dt>
            <dd className="mt-1 font-medium">{CITA_PLACE_LABELS[cita.place]}</dd>
          </div>
        </dl>
      </article>

      {!workspace.canWrite ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Puedes escribir indicaciones, tratamientos y estudios cuando la consulta esté confirmada o realizada.
        </p>
      ) : null}

      {workspace.canWrite && impersonating ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Vista de personal: puedes guardar y publicar en nombre del médico. El plan queda a su nombre y registra que lo
          cargó el personal.
        </p>
      ) : null}

      {section === "indicaciones" ? (
        <div role="tabpanel" id="panel-indicaciones" aria-labelledby="tab-indicaciones" className="space-y-5">
          {workspace.indicacionPublished ? (
            <SectionCard title="Indicaciones publicadas" description="El paciente y el personal ven este texto.">
              <p className="text-sm whitespace-pre-wrap text-foreground">{workspace.indicacionPublished.body}</p>
              {workspace.indicacionPublished.warningSigns ? (
                <p className="mt-3 text-sm text-muted-foreground">{workspace.indicacionPublished.warningSigns}</p>
              ) : null}
              {workspace.indicacionPublished.followUp ? (
                <p className="mt-2 text-sm text-muted-foreground">{workspace.indicacionPublished.followUp}</p>
              ) : null}
            </SectionCard>
          ) : null}
          {workspace.canWrite ? (
            <SectionCard
              title="Indicaciones médicas"
              description="Guarda un borrador mientras redactas. Publica cuando el paciente deba verlas."
            >
              <MedicoIndicacionForm
                consultCitaId={cita.id}
                draft={workspace.indicacionDraft}
                published={workspace.indicacionPublished}
              />
            </SectionCard>
          ) : workspace.indicacionPublished ? null : (
            <p className="text-sm text-muted-foreground">Todavía no hay indicaciones publicadas.</p>
          )}
        </div>
      ) : null}

      {section === "tratamientos" ? (
        <div role="tabpanel" id="panel-tratamientos" aria-labelledby="tab-tratamientos" className="space-y-5">
          {workspace.canWrite ? (
            <SectionCard
              title="Asignar tratamientos"
              description="Elige la vía, completa la línea y publica. El personal aplica lo publicado."
            >
              <MedicoTratamientoForm
                consultCitaId={cita.id}
                catalog={workspace.tratamientoCatalog}
                defaultPlace={cita.place}
                draft={workspace.tratamientoDraft}
                published={workspace.tratamientosPublished}
              />
            </SectionCard>
          ) : null}
          <SectionCard title="Tratamientos de esta consulta" description="Estado de cada línea publicada.">
            <TratamientoReadList ordenes={workspace.tratamientosPublished} />
            {workspace.canWrite
              ? workspace.tratamientosPublished.flatMap((orden) =>
                  orden.items
                    .filter((item) => item.status === "pendiente")
                    .map((item) => (
                      <form key={item.id} action={cancelTratamientoItemAction} className="mt-2">
                        <input type="hidden" name="consult_cita_id" value={cita.id} />
                        <input type="hidden" name="item_id" value={item.id} />
                        <button type="submit" className="text-xs font-medium text-brand">
                          Cancelar {item.label}
                        </button>
                      </form>
                    )),
                )
              : null}
          </SectionCard>
        </div>
      ) : null}

      {section === "estudios" ? (
        <div role="tabpanel" id="panel-estudios" aria-labelledby="tab-estudios" className="space-y-5">
          {workspace.canWrite && catalog ? (
            <SectionCard
              title="Pedir estudios"
              description={
                impersonating
                  ? "Busca uno o más estudios. Quedan pedidos a nombre del médico cuando publicas."
                  : "Busca uno o más estudios. Recepción agenda cada cita después de publicar."
              }
            >
              <MedicoOrdenForm
                consultCitaId={cita.id}
                servicios={catalog.servicios}
                examenes={catalog.examenes}
                alreadyOrdered={alreadyOrdered}
                draft={workspace.estudioDraft}
              />
            </SectionCard>
          ) : null}
          <SectionCard title="Órdenes de esta consulta" description="Estado de cada estudio y el resultado cuando el servicio lo carga.">
            <MedicoOrdenList
              ordenes={workspace.estudiosPublished}
              showPatient={false}
              emptyHint={
                impersonating
                  ? "Todavía no hay estudios publicados en esta consulta."
                  : "Todavía no publicaste estudios en esta consulta."
              }
            />
            {workspace.canWrite
              ? workspace.estudiosPublished.flatMap((orden) =>
                  orden.items
                    .filter((item) => item.status === "pendiente")
                    .map((item) => (
                      <form key={item.id} action={cancelEstudioItemAction} className="mt-2">
                        <input type="hidden" name="consult_cita_id" value={cita.id} />
                        <input type="hidden" name="item_id" value={item.id} />
                        <button type="submit" className="text-xs font-medium text-brand">
                          Cancelar {item.studyLabel}
                        </button>
                      </form>
                    )),
                )
              : null}
          </SectionCard>
        </div>
      ) : null}
    </div>
  );
}
