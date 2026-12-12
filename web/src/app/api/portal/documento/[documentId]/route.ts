import { NextRequest, NextResponse } from "next/server";
import { getClientDocumentBlob } from "@/lib/client-portal-data";
import { getCurrentClient } from "@/lib/client-session";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Streams one of the signed-in client's own documents. The person id comes from the session, never the URL. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ documentId: string }> },
) {
  const client = await getCurrentClient();
  if (!client) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  ensureEnv();
  const { documentId } = await context.params;
  const doc = await getClientDocumentBlob(client.personId, documentId);
  if (!doc) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return streamDocumentBlob(doc);
}
