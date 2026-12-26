import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MesaResultFiles } from "@/components/mesa-result-files";
import { PageHeader } from "@/components/page-header";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS } from "@/lib/cita-labels";
import { canManageEstudioTipo, hasEstudioDesk } from "@/lib/estudio-desk-access";
import { getDeskCita } from "@/lib/estudio-desk-data";
import { resultadoUploadAllowed } from "@/lib/estudio-resultado-rules";
import { moveCitaAction } from "@/app/(reader)/citas/actions";
import { replaceResultadoAction, uploadResultadoAction } from "../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  falta: "Elige un archivo.",
  peso: "El archivo pesa más de 10 MB.",
  tipo: "Usa una imagen JPEG, PNG o WebP, o un PDF.",
  fallo: "No se pudo guardar el archivo. Inténtalo de nuevo.",
  archivo: "Ese archivo no se pudo guardar.",
  permiso: "Tu cuenta no puede gestionar resultados de este departamento.",
  estado: "El resultado se adjunta cuando la cita está confirmada o realizada.",
  datos: "No se encontró la cita.",
  horario: "La hora de fin tiene que ser después del inicio, el mismo día.",
  asignacion: "Elige la especialidad y un médico de esa lista, o un servicio del catálogo.",
  solape: "Ese médico ya tiene una cita en ese horario.",
  enlace: "Ese estudio o esa atención no existe. El estado no cambió.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ citaId: string }>;
}): Promise<Metadata> {
  const { citaId } = await params;
  return { title: `Cita de estudio · Mesa · Ávila GPS`, description: citaId };
}

export default async function EstudioMesaCitaPage({
  params,
  searchParams,
}: {
  params: Promise<{ citaId: string }>;
  searchParams: Promise<{ error?: string | string[]; ok?: string | string[] }>;
}) {
  const user = await requirePermission("estudios.read");
  if (!hasEstudioDesk(user)) redirect("/forbidden");
  const { citaId } = await params;
  const cita = await getDeskCita(user, citaId);
  if (!cita) {
    const { getCita } = await import("@/lib/cita-data");
    const raw = await getCita(citaId);
    if (raw?.estudio_tipo_code) redirect("/forbidden");
    notFound();
  }
  const sp = await searchParams;
  const error = first(sp.error);
  const ok = first(sp.ok);
  const canManageCita = can(user.permissions, "citas.manage");
  const canManageResult = canManageEstudioTipo(user, cita.estudio_tipo_code);
  const open = cita.status === "solicitada" || cita.status === "confirmada";
  const canUpload = canManageResult && resultadoUploadAllowed(cita.status);
  const returnTo = `/estudios/mesa/${cita.id}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mesa de estudios"
        title={cita.person_name}
        description={`${cita.day_label} · ${cita.time_label}–${cita.end_label} · ${cita.estudio_tipo_name}`}
        badges={[{ label: CITA_STATUS_LABELS[cita.status] }]}
        help="Esta es la cita de un paciente en tu departamento. Confirma o cierra la cita si tu rol lo permite, y adjunta el resultado cuando ya esté confirmada."
      />
      {ok ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {ok === "archivo" ? "Resultado guardado." : ok === "reemplazo" ? "Archivo reemplazado." : "Estado actualizado."}
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {ERRORS[error]}
        </p>
      ) : null}
      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Examen</dt>
            <dd>{cita.exam_label || "Sin examen específico"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Lugar</dt>
            <dd>{CITA_PLACE_LABELS[cita.place]}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={`/personas/${cita.person_id}`} className="text-sm font-medium text-brand">
            Ver persona
          </Link>
          <Link href={`/citas/${cita.id}`} className="text-sm font-medium text-brand">
            Ver en la agenda
          </Link>
        </div>
      </section>
      {canManageCita && open ? (
        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-medium">Estado</h2>
          {cita.status === "solicitada" ? (
            <form action={moveCitaAction}>
              <input type="hidden" name="id" value={cita.id} />
              <input type="hidden" name="return_to" value={returnTo} />
              <input type="hidden" name="status" value="confirmada" />
              <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
                Confirmar
              </button>
            </form>
          ) : null}
          <form action={moveCitaAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={cita.id} />
            <input type="hidden" name="return_to" value={returnTo} />
            <button name="status" value="cancelada" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
              Cancelar
            </button>
            <button name="status" value="no_asistio" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
              No asistió
            </button>
          </form>
          <form action={moveCitaAction}>
            <input type="hidden" name="id" value={cita.id} />
            <input type="hidden" name="return_to" value={returnTo} />
            <input type="hidden" name="status" value="realizada" />
            <button type="submit" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
              Marcar realizada
            </button>
          </form>
        </section>
      ) : null}
      <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-medium">Resultado</h2>
        <MesaResultFiles
          files={cita.archivos}
          citaId={cita.id}
          canReplace={canUpload}
          replaceAction={replaceResultadoAction}
        />
        {canUpload ? (
          <form action={uploadResultadoAction} className="grid gap-3">
            <input type="hidden" name="cita_id" value={cita.id} />
            <label className="text-sm font-medium">
              Adjuntar imagen o PDF
              <input
                type="file"
                name="archivo"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="mt-1 block w-full text-sm"
              />
            </label>
            <button type="submit" className="btn-green-gradient justify-self-start rounded-full px-5 py-2.5 text-xs font-medium text-white">
              Guardar resultado
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            {cita.status === "solicitada"
              ? "Confirma la cita antes de adjuntar el resultado."
              : cita.status === "cancelada" || cita.status === "no_asistio"
                ? "Esta cita está cerrada. No se puede adjuntar un resultado."
                : "Tu cuenta puede ver este departamento. Para adjuntar el resultado hace falta el permiso de gestión."}
          </p>
        )}
      </section>
      <Link href={`/estudios/mesa?familia=${cita.estudio_tipo_code}`} className="inline-flex text-sm font-medium text-brand">
        Volver a {cita.estudio_tipo_name}
      </Link>
    </div>
  );
}
