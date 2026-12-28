"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { safeCitasDeskReturn } from "@/lib/cita-agenda";
import { createCita, getCita, moveCitaStatus, reassignCita, searchPeople, type CitaWriteError, type PersonSearch } from "@/lib/cita-data";
import { cancelOpenStudyItemsForConsult, getPendingOrdenItem, releaseOrdenItemForCita } from "@/lib/estudio-orden-data";
import { cancelOpenTratamientosForConsult, moveTratamientoItemStatus } from "@/lib/tratamiento-orden-data";

function fail(
  id: string | null,
  code: CitaWriteError,
  time?: string,
  search?: { q?: string; ci?: string; ordenItemId?: string },
): never {
  const params = new URLSearchParams({ error: code });
  if (time) params.set("hora", time);
  if (search?.q) params.set("q", search.q);
  if (search?.ci) params.set("ci", search.ci);
  if (search?.ordenItemId) params.set("orden_item_id", search.ordenItemId);
  redirect(id ? `/citas/${id}?${params}` : `/citas/nueva?${params}`);
}

export async function searchPatientsAction(name: string, cedula: string): Promise<PersonSearch> {
  await requirePermission("citas.read");
  return searchPeople(name.slice(0, 120), cedula.slice(0, 40));
}

export async function createCitaAction(formData: FormData) {
  const actor = await requirePermission("citas.read");
  const day = String(formData.get("day") || "");
  const ordenItemId = String(formData.get("orden_item_id") || "");
  const pending = ordenItemId ? await getPendingOrdenItem(ordenItemId) : null;
  if (ordenItemId && !pending) {
    fail(null, "datos", undefined, { ordenItemId });
  }
  const result = await createCita({
    personId: pending ? pending.personId : String(formData.get("person_id") || ""),
    name: pending ? pending.personName : String(formData.get("name") || ""),
    phone: pending ? pending.phone || "" : String(formData.get("phone") || ""),
    cedula: pending ? pending.identityNumber || "" : String(formData.get("cedula") || ""),
    createNew: pending ? false : formData.get("create_new") === "1",
    day,
    start: String(formData.get("start") || ""),
    end: String(formData.get("end") || ""),
    place: String(formData.get("place") || ""),
    kind: pending ? "estudio" : String(formData.get("kind") || ""),
    especialidad: String(formData.get("especialidad") || ""),
    medicoId: String(formData.get("medico_id") || ""),
    servicio: pending ? pending.estudioTipoCode : String(formData.get("servicio") || ""),
    exam: pending ? pending.examCode || "" : String(formData.get("exam") || ""),
    createdBy: actor.id,
    ordenItemId: pending ? pending.id : "",
  });
  if (result.error) {
    fail(null, result.error, result.error === "solape" ? result.time : undefined, {
      q: String(formData.get("name") || ""),
      ci: String(formData.get("cedula") || ""),
      ordenItemId: ordenItemId || undefined,
    });
  }
  redirect(`/citas?dia=${result.day}&ok=creada`);
}

export async function reassignCitaAction(formData: FormData) {
  await requirePermission("citas.manage");
  const id = String(formData.get("id") || "");
  const result = await reassignCita({
    id,
    day: String(formData.get("day") || ""),
    start: String(formData.get("start") || ""),
    end: String(formData.get("end") || ""),
    place: String(formData.get("place") || ""),
    kind: String(formData.get("kind") || ""),
    especialidad: String(formData.get("especialidad") || ""),
    medicoId: String(formData.get("medico_id") || ""),
    servicio: String(formData.get("servicio") || ""),
    exam: String(formData.get("exam") || ""),
  });
  if (result.error) fail(id, result.error, result.error === "solape" ? result.time : undefined);
  redirect(`/citas/${id}?ok=reassignada`);
}

function deskReturn(formData: FormData, id: string): string | null {
  const next = String(formData.get("return_to") || "");
  return next === `/estudios/mesa/${id}` ? next : null;
}

export async function moveCitaAction(formData: FormData) {
  await requirePermission("citas.manage");
  const id = String(formData.get("id") || "");
  const desk = deskReturn(formData, id);
  const result = await moveCitaStatus({
    id,
    status: String(formData.get("status") || ""),
    atencionId: String(formData.get("atencion_id") || ""),
    estudioId: String(formData.get("estudio_id") || ""),
  });
  if (result.error) {
    if (desk) redirect(`${desk}?error=${result.error}`);
    fail(id, result.error);
  }
  if (String(formData.get("status") || "") === "cancelada") {
    await releaseOrdenItemForCita(id);
    const cita = await getCita(id);
    if (cita?.medico_id) {
      await cancelOpenStudyItemsForConsult(id);
      await cancelOpenTratamientosForConsult(id);
    }
  }
  redirect(desk ? `${desk}?ok=estado` : `/citas/${id}?ok=estado`);
}

function tratamientoDeskReturn(formData: FormData, ok: boolean): string | null {
  const desk = safeCitasDeskReturn(String(formData.get("return_to") || ""));
  if (!desk) return null;
  const url = new URL(desk, "https://avila.local");
  url.searchParams.set(ok ? "ok" : "error", "tratamiento");
  return `${url.pathname}${url.search}`;
}

export async function moveTratamientoAction(formData: FormData) {
  await requirePermission("citas.manage");
  const itemId = String(formData.get("item_id") || "");
  const result = await moveTratamientoItemStatus({
    itemId,
    status: String(formData.get("status") || ""),
  });
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const desk = tratamientoDeskReturn(formData, result.error === null);
  if (desk) redirect(desk);
  if (result.error !== null) {
    redirect(consultCitaId ? `/citas/${consultCitaId}?error=tratamiento` : "/citas?error=tratamiento");
  }
  redirect(consultCitaId ? `/citas/${consultCitaId}?ok=tratamiento` : "/citas?ok=tratamiento");
}
