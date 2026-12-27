import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CitaAssigneeFields } from "@/components/cita-assignee-fields";
import { ConsultCareRead } from "@/components/consult-care-read";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import {
  CITA_PLACE_LABELS,
  CITA_STATUS_LABELS,
  getCita,
  listCitaAssigneeCatalog,
} from "@/lib/cita-data";
import { CITA_STATUS_TONES } from "@/lib/cita-labels";
import { getPublishedConsultCare } from "@/lib/consult-care-data";
import { formatDateEs } from "@/lib/format";
import { moveCitaAction, moveTratamientoAction, reassignCitaAction } from "../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  horario: "La hora de fin tiene que ser después del inicio, el mismo día.",
  asignacion: "Elige la especialidad y un médico de esa lista, o un servicio del catálogo.",
  solape: "Ese médico ya tiene una cita en ese horario.",
  estado: "Esa cita ya no se puede cambiar.",
  enlace: "Ese estudio o esa atención no existe. El estado no cambió.",
  datos: "No se encontró la cita.",
  tratamiento: "No se pudo cambiar ese tratamiento.",
};

const fieldClass =
  "mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cita = await getCita(id);
  return { title: cita ? `${cita.person_name} · Citas · Ávila GPS` : "Cita · Ávila GPS" };
}

export default async function CitaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string | string[]; ok?: string | string[]; hora?: string | string[] }>;
}) {
  const actor = await requirePermission("citas.read");
  const { id } = await params;
  const sp = await searchParams;
  const cita = await getCita(id);
  if (!cita) notFound();
  const canManage = can(actor.permissions, "citas.manage");
  const open = cita.status === "solicitada" || cita.status === "confirmada";
  const catalog = canManage && open ? await listCitaAssigneeCatalog() : null;
  const care = cita.medico_id ? await getPublishedConsultCare(cita.id) : null;
  const error = first(sp.error);
  const hora = first(sp.hora);
  const ok = first(sp.ok);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agenda"
        title={cita.person_name}
        description={`${formatDateEs(cita.day_label)} · ${cita.time_label}–${cita.end_label} · ${cita.assignee_label}`}
        badges={[{ label: CITA_STATUS_LABELS[cita.status], className: CITA_STATUS_TONES[cita.status] }]}
        help="Esta es una sola cita. El estado dice en qué punto va: solicitada, confirmada o cerrada. Una cita cerrada (realizada, cancelada o sin asistencia) ya no se puede cambiar."
      />
      {ok ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {ok === "reassignada" ? "Cita reasignada." : ok === "tratamiento" ? "Tratamiento actualizado." : "Estado actualizado."}
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error === "solape" && hora ? `Ese médico ya tiene una cita a las ${hora}.` : ERRORS[error]}
        </p>
      ) : null}
      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Lugar</dt>
            <dd>{CITA_PLACE_LABELS[cita.place]}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Examen</dt>
            <dd>{cita.exam_label || "—"}</dd>
          </div>
        </dl>
        <Link href={`/personas/${cita.person_id}`} className="mt-4 inline-flex text-sm font-medium text-brand">
          Ver persona
        </Link>
      </section>
      {canManage && open ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-medium">Estado</h2>
            {cita.status === "solicitada" ? (
              <form action={moveCitaAction}>
                <input type="hidden" name="id" value={cita.id} />
                <input type="hidden" name="status" value="confirmada" />
                <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
                  Confirmar
                </button>
              </form>
            ) : null}
            <form action={moveCitaAction} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={cita.id} />
              <button name="status" value="cancelada" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                Cancelar
              </button>
              <button name="status" value="no_asistio" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                No asistió
              </button>
            </form>
            <form action={moveCitaAction} className="grid gap-3">
              <input type="hidden" name="id" value={cita.id} />
              <input type="hidden" name="status" value="realizada" />
              <label className="text-xs font-medium text-muted-foreground">
                Atención existente, opcional
                <input name="atencion_id" className={fieldClass} />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Estudio existente, opcional
                <input name="estudio_id" className={fieldClass} />
              </label>
              <button type="submit" className="justify-self-start rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                Marcar realizada
              </button>
            </form>
          </section>
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-medium">Reasignar</h2>
            <form action={reassignCitaAction} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={cita.id} />
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-xs font-medium text-muted-foreground">
                  Día
                  <input type="date" name="day" required defaultValue={cita.day_label} className={fieldClass} />
                </label>
                <label className="text-xs font-medium text-muted-foreground">
                  Inicio
                  <input type="time" name="start" required defaultValue={cita.time_label} className={fieldClass} />
                </label>
                <label className="text-xs font-medium text-muted-foreground">
                  Fin
                  <input type="time" name="end" required defaultValue={cita.end_label} className={fieldClass} />
                </label>
              </div>
              <label className="block text-xs font-medium text-muted-foreground">
                Lugar
                <select name="place" defaultValue={cita.place} className={fieldClass}>
                  <option value="consultorio">En Consultorio</option>
                  <option value="hogar">En el Hogar</option>
                </select>
              </label>
              {catalog ? (
                <CitaAssigneeFields
                  catalog={catalog}
                  defaultKind={cita.medico_id ? "consulta" : "estudio"}
                  defaultMedicoId={cita.medico_id ?? ""}
                  defaultServicio={cita.estudio_tipo_code ?? ""}
                  defaultExam={cita.exam_label ?? ""}
                />
              ) : null}
              <button type="submit" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
                Guardar cambios
              </button>
            </form>
          </section>
        </div>
      ) : null}
      {care ? (
        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-medium">Plan de la consulta</h2>
          <p className="text-sm text-muted-foreground">Solo se muestra lo que el médico publicó. Los borradores quedan en el portal médico.</p>
          <ConsultCareRead care={care} emptyHint="El médico todavía no publicó indicaciones, tratamientos ni estudios." />
          {canManage
            ? care.tratamientos.flatMap((orden) =>
                orden.items
                  .filter((item) => item.status === "pendiente" || item.status === "en_curso")
                  .map((item) => (
                    <div key={item.id} className="flex flex-wrap gap-2">
                      {item.status === "pendiente" ? (
                        <form action={moveTratamientoAction}>
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="consult_cita_id" value={cita.id} />
                          <input type="hidden" name="status" value="en_curso" />
                          <button type="submit" className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand">
                            Marcar en curso · {item.label}
                          </button>
                        </form>
                      ) : (
                        <form action={moveTratamientoAction}>
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="consult_cita_id" value={cita.id} />
                          <input type="hidden" name="status" value="aplicado" />
                          <button type="submit" className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand">
                            Marcar aplicado · {item.label}
                          </button>
                        </form>
                      )}
                      <form action={moveTratamientoAction}>
                        <input type="hidden" name="item_id" value={item.id} />
                        <input type="hidden" name="consult_cita_id" value={cita.id} />
                        <input type="hidden" name="status" value="cancelada" />
                        <button type="submit" className="rounded-full border border-border px-4 py-2 text-xs font-medium text-brand">
                          Cancelar · {item.label}
                        </button>
                      </form>
                    </div>
                  )),
              )
            : null}
        </section>
      ) : null}
      <Link href={`/citas?dia=${cita.day_label}`} className="inline-flex text-sm font-medium text-brand">
        Volver al día
      </Link>
    </div>
  );
}
