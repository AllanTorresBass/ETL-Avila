import { NextRequest, NextResponse } from "next/server";
import { getClientResultadoBlob } from "@/lib/client-portal-data";
import { getCurrentClient } from "@/lib/client-session";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

function downloadFilename(originalName: string | null, contentType: string): string {
  const fallback = contentType === "application/pdf" ? "resultado.pdf" : "resultado.jpg";
  const leaf = (originalName || fallback).split(/[/\\]/).pop() || fallback;
  const safe = leaf.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120);
  return safe || fallback;
}

/** Streams one of the signed-in client's own study result files. The person id comes from the session. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const client = await getCurrentClient();
  if (!client) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  ensureEnv();
  const { fileId } = await context.params;
  const file = await getClientResultadoBlob(client.personId, fileId);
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
