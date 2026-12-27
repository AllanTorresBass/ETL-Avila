import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, MapPin, UserRound } from "lucide-react";
import { MedicoOrdenForm } from "@/components/medico-orden-form";
import { MedicoOrdenList } from "@/components/medico-orden-list";
import { SectionCard } from "@/components/section-card";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS, CITA_STATUS_TONES } from "@/lib/cita-labels";
import { listCitaAssigneeCatalog } from "@/lib/cita-data";
import { getMedicoConsult } from "@/lib/estudio-orden-data";
import { formatDateEs } from "@/lib/format";
import { getCurrentMedico } from "@/lib/medico-session";

export const metadata: Metadata = {
  title: "Consulta · Portal de médicos · Ávila GPS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  vacio: "Elige al menos un estudio.",
  duplicado: "Ese estudio ya está pedido en esta consulta.",
  catalogo: "Ese estudio no está en el catálogo.",
  estado: "Solo puedes pedir estudios en una consulta confirmada o realizada.",
  permiso: "No puedes pedir estudios en esta consulta.",
  datos: "No se pudo guardar la orden. Revisa los estudios e intenta de nuevo.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function MedicoConsultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[] }>;
}) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");

  const { id } = await params;
  const sp = await searchParams;
  const detail = await getMedicoConsult(medico.medicoId, id);
  if (!detail) notFound();

  const { cita, ordenes } = detail;
  const canOrder = cita.status === "confirmada" || cita.status === "realizada";
  const impersonating = Boolean(medico.actor);
  const catalog = canOrder ? await listCitaAssigneeCatalog() : null;
  const alreadyOrdered = ordenes.flatMap((orden) =>
    orden.items.flatMap((item) =>
      item.status === "cancelada" || item.citaStatus === "cancelada"
        ? []
        : [{ servicio: item.estudioTipoCode, exam: item.examCode ?? "" }],
    ),
  );
  const error = first(sp.error);
  const ok = first(sp.ok);

  return (
    <div className="space-y-5">
      <Link
        href="/medico?tab=citas"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a mis citas
      </Link>

      <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Consulta</p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight first-letter:uppercase">{formatDateEs(cita.day_label)}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${CITA_STATUS_TONES[cita.status]}`}>
            {CITA_STATUS_LABELS[cita.status]}
          </span>
        </div>
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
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

      {ok === "orden" ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          Estudios pedidos. Recepción los agenda.
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[error]}
        </p>
      ) : null}

      {canOrder && impersonating ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Vista de personal: puedes pedir estudios en nombre del médico. La orden queda a su nombre y registra que la
          cargó el personal. Recepción la agenda.
        </p>
      ) : null}

      {canOrder && catalog ? (
        <SectionCard
          title="Pedir estudios"
          description={
            impersonating
              ? "Elige uno o más estudios. Quedan pedidos a nombre del médico."
              : "Elige uno o más estudios. Recepción agenda cada cita."
          }
        >
          <MedicoOrdenForm
            consultCitaId={cita.id}
            servicios={catalog.servicios}
            examenes={catalog.examenes}
            alreadyOrdered={alreadyOrdered}
          />
        </SectionCard>
      ) : null}

      {!canOrder ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Puedes pedir estudios cuando la consulta esté confirmada o realizada.
        </p>
      ) : null}

      <SectionCard title="Órdenes de esta consulta" description="Estado de cada estudio y el resultado cuando el servicio lo carga.">
        <MedicoOrdenList
          ordenes={ordenes}
          showPatient={false}
          emptyHint={
            impersonating
              ? "Todavía no hay estudios pedidos en esta consulta."
              : "Todavía no pediste estudios en esta consulta."
          }
        />
      </SectionCard>
    </div>
  );
}
