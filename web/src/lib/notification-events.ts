import { CITA_STATUS_LABELS, getCita } from "@/lib/cita-data";
import { sql } from "@/lib/db";
import { notify } from "@/lib/notification-data";
import { shortDay } from "@/lib/notification-format";
import type { SessionUser } from "@/lib/session-db";

type Actor = Pick<SessionUser, "id" | "fullName" | "email">;

function nameOf(actor: Pick<SessionUser, "fullName" | "email">): string {
  return actor.fullName?.trim() || actor.email;
}

/** A failed notification must never undo or block the action that caused it. */
async function quietly(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    console.error("notification failed", error);
  }
}

async function citaCreator(id: string): Promise<string | null> {
  const db = sql();
  const [row] = await db`SELECT created_by::text AS created_by FROM avila.cita WHERE id = ${id}::uuid`;
  return typeof row?.created_by === "string" ? row.created_by : null;
}

export async function notifyCitaCreated(actor: Actor, citaId: string): Promise<void> {
  await quietly(async () => {
    const cita = await getCita(citaId);
    if (!cita) return;
    await notify({
      kind: "cita_creada",
      title: `Cita nueva: ${cita.person_name}`,
      body: `${nameOf(actor)} la agendó para el ${shortDay(cita.day_label)} a las ${cita.time_label} · ${cita.assignee_label}`,
      href: `/citas/${cita.id}`,
      actorId: actor.id,
      permission: "citas.manage",
      excludeUserId: actor.id,
    });
  });
}

export async function notifyCitaStatus(actor: Actor, citaId: string): Promise<void> {
  await quietly(async () => {
    const cita = await getCita(citaId);
    if (!cita) return;
    const creator = await citaCreator(citaId);
    const input = {
      kind: "cita_estado",
      title: `Cita ${CITA_STATUS_LABELS[cita.status].toLowerCase()}: ${cita.person_name}`,
      body: `${nameOf(actor)} la marcó así · ${shortDay(cita.day_label)} a las ${cita.time_label}`,
      href: `/citas/${cita.id}`,
      actorId: actor.id,
      excludeUserId: actor.id,
    } as const;
    await notify({ ...input, permission: "citas.manage", userId: creator });
  });
}

export async function notifyCitaReassigned(actor: Actor, citaId: string): Promise<void> {
  await quietly(async () => {
    const cita = await getCita(citaId);
    if (!cita) return;
    const creator = await citaCreator(citaId);
    await notify({
      kind: "cita_reasignada",
      title: `Cita reprogramada: ${cita.person_name}`,
      body: `${nameOf(actor)} la movió al ${shortDay(cita.day_label)} a las ${cita.time_label} · ${cita.assignee_label}`,
      href: `/citas/${cita.id}`,
      actorId: actor.id,
      permission: "citas.manage",
      userId: creator,
      excludeUserId: actor.id,
    });
  });
}

async function roleName(code: string): Promise<string> {
  const db = sql();
  const [row] = await db`SELECT name_es FROM avila.app_role WHERE code = ${code}`;
  return typeof row?.name_es === "string" ? row.name_es : code;
}

export async function notifyAccountCreated(actor: Actor, email: string, role: string): Promise<void> {
  await quietly(async () => {
    await notify({
      kind: "cuenta_creada",
      title: `Cuenta nueva: ${email}`,
      body: `${nameOf(actor)} la creó con el rol ${await roleName(role)}`,
      href: "/usuarios",
      actorId: actor.id,
      permission: "users.manage",
      excludeUserId: actor.id,
    });
  });
}

export async function notifyRoleChanged(actor: Actor, targetId: string, role: string): Promise<void> {
  if (actor.id === targetId) return;
  await quietly(async () => {
    await notify({
      kind: "cuenta_rol",
      title: `Tu rol ahora es ${await roleName(role)}`,
      body: `${nameOf(actor)} cambió tu rol. Revisa qué puedes hacer en Mi acceso.`,
      href: "/perfil?vista=acceso",
      actorId: actor.id,
      userId: targetId,
    });
  });
}

/** `byAdmin` is the person who reset it, or null when the owner changed it. */
export async function notifyPasswordChanged(targetId: string, byAdmin: Actor | null): Promise<void> {
  await quietly(async () => {
    await notify({
      kind: "seguridad_clave",
      title: byAdmin ? "Un administrador cambió tu contraseña" : "Cambiaste tu contraseña",
      body: byAdmin
        ? `${nameOf(byAdmin)} la restableció. Si no lo esperabas, avisa a un super admin.`
        : "Cerramos tus otras sesiones. Si no fuiste tú, avisa a un super admin.",
      href: "/perfil?vista=seguridad",
      actorId: byAdmin?.id ?? targetId,
      userId: targetId,
    });
  });
}

export async function notifyConsultCarePublished(
  kind: "indicacion" | "tratamiento" | "estudio",
  consultCitaId: string,
  actorId: string | null,
): Promise<void> {
  await quietly(async () => {
    const cita = await getCita(consultCitaId);
    if (!cita) return;
    const spec =
      kind === "indicacion"
        ? { kind: "indicacion_publicada" as const, title: "Nueva indicación publicada" }
        : kind === "tratamiento"
          ? { kind: "tratamiento_publicado" as const, title: "Tratamiento por aplicar" }
          : { kind: "estudio_publicado" as const, title: "Estudios por agendar" };
    await notify({
      kind: spec.kind,
      title: spec.title,
      body: "Hay un plan publicado en una consulta.",
      href: `/citas/${cita.id}`,
      actorId,
      permission: "citas.manage",
      excludeUserId: actorId,
      dedupeKey: `${spec.kind}:${cita.id}:${cita.status}`,
    });
  });
}

export async function notifyReviewResolved(actor: Actor, decision: "accept" | "reject"): Promise<void> {
  await quietly(async () => {
    await notify({
      kind: "revision_resuelta",
      title: decision === "accept" ? "Propuesta de revisión aceptada" : "Propuesta de revisión rechazada",
      body: `${nameOf(actor)} la resolvió.`,
      href: "/revision",
      actorId: actor.id,
      permission: "revision.review",
      excludeUserId: actor.id,
    });
  });
}
