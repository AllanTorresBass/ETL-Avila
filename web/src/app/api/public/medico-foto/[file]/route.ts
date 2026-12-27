import { get } from "@vercel/blob";
import { NextResponse, type NextRequest } from "next/server";
import { doctorPhotoPathname, isDoctorPhotoFile } from "@/lib/doctor-photo-rules";
import { ensureEnv } from "@/lib/env";

/** Serves a doctor portrait from the private store to visitors. Only files uploaded through the CMS match the name pattern. */
export async function GET(_request: NextRequest, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  if (!isDoctorPhotoFile(file)) return new NextResponse("Not found", { status: 404 });

  ensureEnv();
  const result = await get(doctorPhotoPathname(file), {
    access: "private",
    token: process.env.BLOB_READ_WRITE_TOKEN,
  }).catch(() => null);
  if (!result || result.statusCode !== 200) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      "X-Content-Type-Options": "nosniff",
      // Every upload gets a new random file name, so a cached copy never goes stale.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
