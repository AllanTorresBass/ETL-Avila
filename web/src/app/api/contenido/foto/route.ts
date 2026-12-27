import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { NextResponse, type NextRequest } from "next/server";
import { isApiDenial, requireApiPermission } from "@/lib/auth";
import { checkDoctorPhoto, doctorPhotoPathname, doctorPhotoUrl } from "@/lib/doctor-photo-rules";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Browsers send Origin on cross-site POSTs; a different host than the one being called is rejected. */
function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Stores a doctor portrait in the private store and returns the public URL the site will serve it from. */
export async function POST(request: NextRequest) {
  const actor = await requireApiPermission("contenido.manage");
  if (isApiDenial(actor)) return actor;
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("foto");
  if (!(file instanceof File)) return NextResponse.json({ error: "falta" }, { status: 400 });

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const check = checkDoctorPhoto(file.size, head);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.error === "peso" ? 413 : 400 });

  ensureEnv();
  const name = `${randomUUID()}.${check.type.extension}`;
  try {
    await put(doctorPhotoPathname(name), file, {
      access: "private",
      contentType: check.type.contentType,
      addRandomSuffix: false,
      allowOverwrite: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  } catch {
    return NextResponse.json({ error: "fallo" }, { status: 500 });
  }
  return NextResponse.json({ url: doctorPhotoUrl(name) });
}
