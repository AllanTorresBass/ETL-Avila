import { NextRequest, NextResponse } from "next/server";
import { requireReaderApi } from "@/lib/auth";
import { getUploadedDocumentBlob } from "@/lib/document-blob-data";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Stream document bytes for authenticated staff. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ documentId: string }> },
) {
  const denied = await requireReaderApi();
  if (denied) return denied;

  ensureEnv();
  const { documentId } = await context.params;
  const doc = await getUploadedDocumentBlob(documentId);
  if (!doc) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return streamDocumentBlob(doc);
}
