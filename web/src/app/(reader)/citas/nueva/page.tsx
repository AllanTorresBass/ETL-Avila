import type { Metadata } from "next";
import Link from "next/link";
import { CitaAssigneeFields } from "@/components/cita-assignee-fields";
import { CitaPersonSearch } from "@/components/cita-person-search";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { listCitaAssigneeCatalog, parseCitaDay, searchPeople, todayInCaracas } from "@/lib/cita-data";
import { getPendingOrdenItem } from "@/lib/estudio-orden-data";
import { createCitaAction } from "../actions";

export const metadata: Metadata = {
  title: "Nueva cita · Ávila GPS",
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  nombre: "Indica el nombre del paciente.",
  horario: "La hora de fin tiene que ser después del inicio, el mismo día.",
  asignacion: "Elige la especialidad y un médico de esa lista, o un servicio del catálogo.",
  solape: "Ese médico ya tiene una cita en ese horario.",
  persona: "Ese nombre ya está en Personas. Elige la ficha o confirma que es un paciente nuevo.",
  sin_nombre: "Esa cédula está en una ficha sin nombre. Revisa Personas antes de agendar.",
  datos: "Revisa el lugar y vuelve a guardar.",
};

const fieldClass =
  "mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function NuevaCitaPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    ci?: string | string[];
    error?: string | string[];
    hora?: string | string[];
    orden_item_id?: string | string[];
    dia?: string | string[];
  }>;
}) {
  await requirePermission("citas.read");
  const sp = await searchParams;
  const q = first(sp.q);
  const ci = first(sp.ci);
  const error = first(sp.error);
  const hora = first(sp.hora);
  const ordenItemId = first(sp.orden_item_id);
  const pending = ordenItemId ? await getPendingOrdenItem(ordenItemId) : null;
  const [found, catalog] = await Promise.all([
    pending ? Promise.resolve({ matches: [], truncated: false, tooShort: false }) : searchPeople(q, ci),
    listCitaAssigneeCatalog(),
  ]);
  const requestedDay = first(sp.dia);
  const day = parseCitaDay(requestedDay || pending?.consultDay || todayInCaracas());
  const backHref = `/citas?dia=${day}`;
  const initialPerson = pending
    ? {
        id: pending.personId,
        full_name: pending.personName,
        identity_number: pending.identityNumber,
        phone: pending.phone,
      }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agenda"
        title="Nueva cita"
        description={
          pending
            ? "Agenda el estudio que pidió el médico. El paciente y el examen ya vienen elegidos."
            : "Busca al paciente. Si no existe, la ficha se crea al guardar la cita."
        }
        help="Primero busca a la persona por nombre o cédula. Después elige un médico o un servicio, el día y la hora. Si el médico ya tiene una cita a esa hora, te avisaremos antes de guardar."
      />
      {ordenItemId && !pending ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          Esa orden ya no está pendiente de agenda.
        </p>
      ) : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error === "solape" && hora ? `Ese médico ya tiene una cita a las ${hora}.` : ERRORS[error]}
        </p>
      ) : null}
      {pending ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          {pending.studyLabel} · pedido por {pending.medicoName} · consulta {pending.consultDayLabel}
          {pending.consultTime ? ` · ${pending.consultTime}` : ""}
        </p>
      ) : null}
      <form action={createCitaAction} className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        {pending ? <input type="hidden" name="orden_item_id" value={pending.id} /> : null}
        <CitaPersonSearch
          initialName={pending ? pending.personName : q}
          initialCedula={pending ? pending.identityNumber || "" : ci}
          initialFound={found}
          initialPerson={initialPerson}
          lockPerson={Boolean(pending)}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Día
            <input type="date" name="day" required defaultValue={parseCitaDay(day)} className={fieldClass} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Inicio
            <input type="time" name="start" required defaultValue="09:00" className={fieldClass} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Fin
            <input type="time" name="end" required defaultValue="09:30" className={fieldClass} />
          </label>
        </div>
        <label className="block text-xs font-medium text-muted-foreground">
          Lugar
          <select name="place" defaultValue="consultorio" className={fieldClass}>
            <option value="consultorio">En Consultorio</option>
            <option value="hogar">En el Hogar</option>
          </select>
        </label>
        <CitaAssigneeFields
          catalog={catalog}
          defaultKind={pending ? "estudio" : "consulta"}
          defaultMedicoId=""
          defaultServicio={pending?.estudioTipoCode ?? ""}
          defaultExam={pending?.examCode ?? ""}
          lockEstudio={Boolean(pending)}
        />
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
            Guardar cita
          </button>
          <Link href={backHref} className="rounded-full border border-border px-5 py-2.5 text-xs font-medium text-brand">
            Volver al día
          </Link>
        </div>
      </form>
    </div>
  );
}
