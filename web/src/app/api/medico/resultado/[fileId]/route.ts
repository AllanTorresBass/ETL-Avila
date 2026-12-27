import { NextRequest, NextResponse } from "next/server";
import { getMedicoOrdenResultadoBlob } from "@/lib/estudio-orden-data";
import { getCurrentMedico } from "@/lib/medico-session";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

function downloadFilename(originalName: string | null, contentType: string): string {
  const fallback = contentType === "application/pdf" ? "resultado.pdf" : "resultado.jpg";
  const leaf = (originalName || fallback).split(/[/\\]/).pop() || fallback;
  const safe = leaf.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120);
  return safe || fallback;
}

/** Streams a study result only when it belongs to an order this doctor placed. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const medico = await getCurrentMedico();
  if (!medico) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  ensureEnv();
  const { fileId } = await context.params;
  const file = await getMedicoOrdenResultadoBlob(medico.medicoId, fileId);
  if (!file) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const response = await streamDocumentBlob({
    blob_url: null,
    blob_pathname: file.blob_pathname,
    content_type: file.content_type,
    upload_status: "uploaded",
  });
  response.headers.set("Cache-Control", "private, no-store");
  if (request.nextUrl.searchParams.get("download") === "1") {
    const name = downloadFilename(file.original_name, file.content_type);
    response.headers.set("Content-Disposition", `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  }
  return response;
}
