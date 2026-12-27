"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  findMedicoByLogin,
  getMedicoCredentials,
  setMedicoPassword,
} from "@/lib/medico-account-data";
import {
  MEDICO_PASSWORD_MESSAGES,
  isValidMedicoLogin,
  medicoDefaultPassword,
  medicoPasswordIssue,
} from "@/lib/medico-rules";
import { createMedicoSession, destroyMedicoSession, getCurrentMedico } from "@/lib/medico-session";
import { clearLoginAttempts, registerLoginAttempt } from "@/lib/login-throttle";
import { LOGIN_WINDOW_MINUTES, clientIp } from "@/lib/login-throttle-rules";
import {
  publishIndicacion,
  saveIndicacionDraft,
  type CareWriteError,
} from "@/lib/consult-care-data";
import {
  cancelEstudioOrdenItem,
  publishEstudioOrden,
  saveEstudioOrdenDraft,
  type OrdenWriteError,
} from "@/lib/estudio-orden-data";
import {
  cancelTratamientoItem,
  publishTratamientoOrden,
  saveTratamientoDraft,
  type TratamientoItemInput,
  type TratamientoWriteError,
} from "@/lib/tratamiento-orden-data";
import { notifyConsultCarePublished } from "@/lib/notification-events";
import { hashPassword, verifyPassword } from "@/lib/password";

let dummyHash: string | null = null;

async function rejectHash(): Promise<string> {
  if (!dummyHash) dummyHash = await hashPassword("not-a-real-password");
  return dummyHash;
}

export type MedicoFormState = { error: string; attempt: number } | null;

export async function medicoSignIn(prev: MedicoFormState, formData: FormData): Promise<NonNullable<MedicoFormState>> {
  const login = String(formData.get("login") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const attempt = (prev?.attempt ?? 0) + 1;
  const failed = { error: "El usuario o la contraseña no coinciden. Revísalos e intenta de nuevo.", attempt };

  const throttleKey = `m:${login || "empty"}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.`, attempt };
  }

  if (!isValidMedicoLogin(login)) {
    await verifyPassword(password, await rejectHash());
    return failed;
  }

  const account = await findMedicoByLogin(login);
  const hash = account?.passwordHash || (await rejectHash());
  const valid = await verifyPassword(password, hash);
  if (!account || !account.active || account.merged || !valid) return failed;

  await clearLoginAttempts(throttleKey);
  await createMedicoSession(account.id);
  redirect("/medico");
}

export type MedicoChangePasswordState = { error?: string; done?: boolean; attempt: number } | null;

export async function changeMedicoPassword(
  prev: MedicoChangePasswordState,
  formData: FormData,
): Promise<NonNullable<MedicoChangePasswordState>> {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  if (medico.actor) {
    return { error: "No puedes cambiar la contraseña mientras ves la cuenta de un médico.", attempt: (prev?.attempt ?? 0) + 1 };
  }

  const current = String(formData.get("current") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const attempt = (prev?.attempt ?? 0) + 1;

  const throttleKey = `mp:${medico.accountId}`;
  const { blocked } = await registerLoginAttempt(throttleKey, clientIp(await headers()));
  if (blocked) {
    return { error: `Demasiados intentos. Espera ${LOGIN_WINDOW_MINUTES} minutos e intenta de nuevo.`, attempt };
  }

  const credentials = await getMedicoCredentials(medico.accountId);
  const currentOk =
    credentials != null && (await verifyPassword(current, credentials.passwordHash));
  if (!currentOk) return { error: "La contraseña actual no es correcta.", attempt };
  await clearLoginAttempts(throttleKey);

  const issue = medicoPasswordIssue(password, confirm, medico.login, medicoDefaultPassword());
  if (issue) return { error: MEDICO_PASSWORD_MESSAGES[issue], attempt };

  await setMedicoPassword(medico.accountId, await hashPassword(password));
  await createMedicoSession(medico.accountId);
  return { done: true, attempt };
}

export async function medicoSignOut() {
  const { wasImpersonating, medicoId } = await destroyMedicoSession();
  if (wasImpersonating) redirect(medicoId ? `/medicos/${medicoId}` : "/medicos");
  redirect("/medico/entrar");
}

function parseOrdenItems(formData: FormData): { servicio: string; exam: string }[] {
  return formData.getAll("item").flatMap((value) => {
    const raw = String(value);
    const split = raw.indexOf(":");
    const servicio = (split === -1 ? raw : raw.slice(0, split)).trim();
    const exam = split === -1 ? "" : raw.slice(split + 1).trim();
    return servicio ? [{ servicio, exam }] : [];
  });
}

function consultPath(consultCitaId: string, seccion: string, query: Record<string, string>): string {
  const params = new URLSearchParams({ seccion, ...query });
  return `/medico/citas/${consultCitaId}?${params.toString()}`;
}

function revalidateConsult(consultCitaId: string) {
  revalidatePath("/medico");
  revalidatePath(`/medico/citas/${consultCitaId}`);
  revalidatePath("/citas");
  revalidatePath(`/citas/${consultCitaId}`);
  revalidatePath("/portal");
  revalidatePath(`/portal/citas/${consultCitaId}`);
}

function parseTratamientoItems(formData: FormData): TratamientoItemInput[] {
  const routes = formData.getAll("route").map((value) => String(value));
  const labels = formData.getAll("label").map((value) => String(value));
  const doses = formData.getAll("dose").map((value) => String(value));
  const frequencies = formData.getAll("frequency").map((value) => String(value));
  const durations = formData.getAll("duration").map((value) => String(value));
  const places = formData.getAll("place").map((value) => String(value));
  const notes = formData.getAll("item_notes").map((value) => String(value));
  return routes.flatMap((route, index) => {
    const label = labels[index] ?? "";
    if (!route.trim() && !label.trim()) return [];
    return [
      {
        route,
        label,
        dose: doses[index] ?? "",
        frequency: frequencies[index] ?? "",
        duration: durations[index] ?? "",
        place: places[index] ?? "",
        notes: notes[index] ?? "",
      },
    ];
  });
}

export async function saveIndicacionDraftAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: CareWriteError): never => {
    redirect(consultPath(consultCitaId, "indicaciones", { error: code }));
  };
  const result = await saveIndicacionDraft({
    medicoId: medico.medicoId,
    consultCitaId,
    body: String(formData.get("body") || ""),
    warningSigns: String(formData.get("warning_signs") || ""),
    followUp: String(formData.get("follow_up") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "indicaciones", { ok: "borrador" }));
}

export async function publishIndicacionAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: CareWriteError): never => {
    redirect(consultPath(consultCitaId, "indicaciones", { error: code }));
  };
  const result = await publishIndicacion({
    medicoId: medico.medicoId,
    consultCitaId,
    body: String(formData.get("body") || ""),
    warningSigns: String(formData.get("warning_signs") || ""),
    followUp: String(formData.get("follow_up") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  await notifyConsultCarePublished("indicacion", consultCitaId, medico.actor?.id ?? null);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "indicaciones", { ok: "indicacion" }));
}

export async function saveTratamientoDraftAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: TratamientoWriteError): never => {
    redirect(consultPath(consultCitaId, "tratamientos", { error: code }));
  };
  const result = await saveTratamientoDraft({
    medicoId: medico.medicoId,
    consultCitaId,
    items: parseTratamientoItems(formData),
    notes: String(formData.get("notes") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "tratamientos", { ok: "borrador" }));
}

export async function publishTratamientoAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: TratamientoWriteError): never => {
    redirect(consultPath(consultCitaId, "tratamientos", { error: code }));
  };
  const result = await publishTratamientoOrden({
    medicoId: medico.medicoId,
    consultCitaId,
    items: parseTratamientoItems(formData),
    notes: String(formData.get("notes") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  await notifyConsultCarePublished("tratamiento", consultCitaId, medico.actor?.id ?? null);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "tratamientos", { ok: "tratamiento" }));
}

export async function cancelTratamientoItemAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: TratamientoWriteError): never => {
    redirect(consultPath(consultCitaId, "tratamientos", { error: code }));
  };
  const result = await cancelTratamientoItem({
    medicoId: medico.medicoId,
    itemId: String(formData.get("item_id") || ""),
  });
  if (result.error !== null) fail(result.error);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "tratamientos", { ok: "cancelada" }));
}

export async function saveEstudioDraftAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: OrdenWriteError): never => {
    redirect(consultPath(consultCitaId, "estudios", { error: code }));
  };
  const result = await saveEstudioOrdenDraft({
    medicoId: medico.medicoId,
    consultCitaId,
    items: parseOrdenItems(formData),
    notes: String(formData.get("notes") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "estudios", { ok: "borrador" }));
}

export async function publishEstudioOrdenAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: OrdenWriteError): never => {
    redirect(consultPath(consultCitaId, "estudios", { error: code }));
  };
  const result = await publishEstudioOrden({
    medicoId: medico.medicoId,
    consultCitaId,
    items: parseOrdenItems(formData),
    notes: String(formData.get("notes") || ""),
    createdByUserId: medico.actor?.id ?? null,
  });
  if (result.error) fail(result.error);
  await notifyConsultCarePublished("estudio", consultCitaId, medico.actor?.id ?? null);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "estudios", { ok: "orden" }));
}

export async function cancelEstudioItemAction(formData: FormData) {
  const medico = await getCurrentMedico();
  if (!medico) redirect("/medico/entrar");
  const consultCitaId = String(formData.get("consult_cita_id") || "");
  const fail = (code: OrdenWriteError): never => {
    redirect(consultPath(consultCitaId, "estudios", { error: code }));
  };
  const result = await cancelEstudioOrdenItem({
    medicoId: medico.medicoId,
    itemId: String(formData.get("item_id") || ""),
  });
  if (result.error !== null) fail(result.error);
  revalidateConsult(consultCitaId);
  redirect(consultPath(consultCitaId, "estudios", { ok: "cancelada" }));
}

export async function createEstudioOrdenAction(formData: FormData) {
  await publishEstudioOrdenAction(formData);
}
