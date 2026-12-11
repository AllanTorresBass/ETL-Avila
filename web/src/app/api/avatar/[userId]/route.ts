import { NextResponse, type NextRequest } from "next/server";
import { get } from "@vercel/blob";
import { isAvatarPathname } from "@/lib/avatar-rules";
import { ensureEnv } from "@/lib/env";
import { getAvatarPathname } from "@/lib/profile-data";
import { isUuid } from "@/lib/profile-rules";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Streams a profile photo from the private store to any signed-in account. */
export async function GET(_request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { userId } = await context.params;
  if (!isUuid(userId)) return new NextResponse("Not found", { status: 404 });

  ensureEnv();
  const pathname = await getAvatarPathname(userId);
  if (!isAvatarPathname(pathname, userId)) return new NextResponse("Not found", { status: 404 });

  const result = await get(pathname, { access: "private", token: process.env.BLOB_READ_WRITE_TOKEN });
  if (!result || result.statusCode !== 200) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      "X-Content-Type-Options": "nosniff",
      // The ?v= stamp in the URL changes on every upload, so a cached copy is never stale.
      "Cache-Control": "private, max-age=86400",
    },
  });
}
