import { NextRequest, NextResponse } from "next/server";
import { getMedicoDocumentBlob } from "@/lib/medico-portal-data";
import { getCurrentMedico } from "@/lib/medico-session";
import { streamDocumentBlob } from "@/lib/document-stream";
import { ensureEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Streams one of the signed-in doctor's own atención documents. The medico id comes from the session. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ documentId: string }> },
) {
  const medico = await getCurrentMedico();
  if (!medico) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  ensureEnv();
  const { documentId } = await context.params;
  const doc = await getMedicoDocumentBlob(medico.medicoId, documentId);
  if (!doc) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return streamDocumentBlob(doc);
}
