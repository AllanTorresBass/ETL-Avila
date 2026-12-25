"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { parsePublicSite } from "@/lib/public-site";
import { discardPublicSiteDraft, publishPublicSite, savePublicSiteDraft } from "@/lib/public-site-data";

function back(path: string, key: "ok" | "error", value: string): never {
  const params = new URLSearchParams({ [key]: value });
  redirect(`${path}?${params}`);
}

function parseDocument(formData: FormData) {
  const raw = String(formData.get("document") || "");
  try {
    return parsePublicSite(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export async function saveContenidoDraftAction(formData: FormData) {
  const actor = await requirePermission("contenido.manage");
  const section = String(formData.get("section") || "/contenido");
  const document = parseDocument(formData);
  if (!document) back(section, "error", "datos");
  const result = await savePublicSiteDraft(document, actor.id);
  if (result.error) back(section, "error", result.error);
  revalidatePath("/contenido");
  back(section, "ok", "guardado");
}

export async function publishContenidoAction() {
  const actor = await requirePermission("contenido.manage");
  const result = await publishPublicSite(actor.id);
  if (result.error) back("/contenido", "error", result.error);
  revalidatePath("/");
  revalidatePath("/nosotros");
  revalidatePath("/servicios");
  revalidatePath("/equipo-medico");
  revalidatePath("/contacto");
  revalidatePath("/robots.txt");
  revalidatePath("/sitemap.xml");
  revalidatePath("/contenido");
  back("/contenido", "ok", "publicado");
}

export async function discardContenidoDraftAction() {
  const actor = await requirePermission("contenido.manage");
  await discardPublicSiteDraft(actor.id);
  revalidatePath("/contenido");
  back("/contenido", "ok", "descartado");
}
