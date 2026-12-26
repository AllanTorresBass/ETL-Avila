import { NextRequest, NextResponse } from "next/server";
import { isApiDenial, requireApiPermission } from "@/lib/auth";
import { getResultadoBlobForUser } from "@/lib/estudio-desk-data";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Stream a staff-uploaded study result after the department grant is checked. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const gate = await requireApiPermission("estudios.read");
  if (isApiDenial(gate)) return gate;

  ensureEnv();
  const { fileId } = await context.params;
  const file = await getResultadoBlobForUser(gate, fileId);
  if (!file) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const response = await streamDocumentBlob({
    blob_url: null,
    blob_pathname: file.blob_pathname,
    content_type: file.content_type,
    upload_status: "uploaded",
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
