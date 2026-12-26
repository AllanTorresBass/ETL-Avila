"use server";

import { del, put } from "@vercel/blob";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { canManageEstudioTipo } from "@/lib/estudio-desk-access";
import {
  addResultadoArchivo,
  getDeskCita,
  replaceResultadoArchivo,
  type ResultadoWriteError,
} from "@/lib/estudio-desk-data";
import { checkResultadoFile, isResultadoPathname } from "@/lib/estudio-resultado-rules";
import { ensureEnv } from "@/lib/env";

function fail(citaId: string, code: ResultadoWriteError | "falta" | "peso" | "tipo" | "fallo"): never {
  redirect(`/estudios/mesa/${citaId}?error=${code}`);
}

async function readCheckedFile(formData: FormData): Promise<
  | { ok: true; file: File; type: { contentType: string; extension: string } }
  | { ok: false; error: "falta" | "peso" | "tipo" }
> {
  const file = formData.get("archivo");
  if (!(file instanceof File)) return { ok: false, error: "falta" };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const check = checkResultadoFile(file.size, head);
  if (!check.ok) return check;
  return { ok: true, file, type: check.type };
}

async function deleteBlobQuietly(pathname: string | null, citaId: string) {
  if (!pathname || !isResultadoPathname(pathname, citaId)) return;
  try {
    await del(pathname, { token: process.env.BLOB_READ_WRITE_TOKEN });
  } catch {
    // The row already points at the new file.
  }
}

export async function uploadResultadoAction(formData: FormData) {
  const user = await requirePermission("estudios.read");
  const citaId = String(formData.get("cita_id") || "");
  const cita = await getDeskCita(user, citaId);
  if (!cita) fail(citaId, "datos");
  if (!canManageEstudioTipo(user, cita.estudio_tipo_code)) fail(cita.id, "permiso");
  const checked = await readCheckedFile(formData);
  if (!checked.ok) fail(cita.id, checked.error);

  ensureEnv();
  let pathname = "";
  try {
    const blob = await put(`estudio-resultados/${cita.id}/resultado.${checked.type.extension}`, checked.file, {
      access: "private",
      contentType: checked.type.contentType,
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    pathname = blob.pathname;
    const saved = await addResultadoArchivo({
      user,
      citaId: cita.id,
      pathname,
      contentType: checked.type.contentType,
      byteSize: checked.file.size,
      originalName: checked.file.name,
    });
    if (saved.error) {
      await deleteBlobQuietly(pathname, cita.id);
      fail(cita.id, saved.error);
    }
  } catch {
    if (pathname) await deleteBlobQuietly(pathname, cita.id);
    fail(cita.id, "fallo");
  }
  redirect(`/estudios/mesa/${cita.id}?ok=archivo`);
}

export async function replaceResultadoAction(formData: FormData) {
  const user = await requirePermission("estudios.read");
  const citaId = String(formData.get("cita_id") || "");
  const fileId = String(formData.get("file_id") || "");
  const cita = await getDeskCita(user, citaId);
  if (!cita) fail(citaId, "datos");
  if (!canManageEstudioTipo(user, cita.estudio_tipo_code)) fail(cita.id, "permiso");
  const checked = await readCheckedFile(formData);
  if (!checked.ok) fail(cita.id, checked.error);

  ensureEnv();
  let pathname = "";
  try {
    const blob = await put(`estudio-resultados/${cita.id}/resultado.${checked.type.extension}`, checked.file, {
      access: "private",
      contentType: checked.type.contentType,
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    pathname = blob.pathname;
    const saved = await replaceResultadoArchivo({
      user,
      citaId: cita.id,
      fileId,
      pathname,
      contentType: checked.type.contentType,
      byteSize: checked.file.size,
      originalName: checked.file.name,
    });
    if (saved.error) {
      await deleteBlobQuietly(pathname, cita.id);
      fail(cita.id, saved.error);
    }
    await deleteBlobQuietly(saved.previousPath, cita.id);
  } catch {
    if (pathname) await deleteBlobQuietly(pathname, cita.id);
    fail(cita.id, "fallo");
  }
  redirect(`/estudios/mesa/${cita.id}?ok=reemplazo`);
}
