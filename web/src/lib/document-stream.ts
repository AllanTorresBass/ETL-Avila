import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import type { UploadedBlobRow } from "@/lib/document-blob-data";

/**
 * Streams the bytes of an uploaded document. Callers must authorize first: this checks nothing.
 * Supports public blob URLs (legacy) and private pathnames via @vercel/blob get().
 */
export async function streamDocumentBlob(doc: UploadedBlobRow): Promise<NextResponse> {
  const headers = new Headers();
  headers.set("Cache-Control", "private, max-age=300");
  headers.set("X-Content-Type-Options", "nosniff");

  if (doc.blob_pathname && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const result = await get(doc.blob_pathname, {
        access: "private",
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      if (result?.stream) {
        headers.set("Content-Type", doc.content_type || result.blob.contentType || "image/png");
        return new NextResponse(result.stream, { status: 200, headers });
      }
    } catch {
      // Fall through to the public URL for stores still on public access.
    }
  }

  if (!doc.blob_url) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const upstream = await fetch(doc.blob_url);
  if (!upstream.ok) {
    return NextResponse.json({ error: "blob_fetch_failed" }, { status: 502 });
  }
  headers.set("Content-Type", doc.content_type || upstream.headers.get("content-type") || "image/png");
  return new NextResponse(upstream.body, { status: 200, headers });
}
