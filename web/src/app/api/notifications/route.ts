import { NextResponse } from "next/server";
import { countUnread, latestNotifications, syncScheduledNotifications } from "@/lib/notification-data";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const PREVIEW_LIMIT = 8;

/** What the header bell shows: the unread count and the latest few items for the signed-in account. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    await syncScheduledNotifications();
  } catch {
    // A failed reminder sync must not hide the notifications the person already has.
  }

  const [unread, items] = await Promise.all([countUnread(user.id), latestNotifications(user.id, PREVIEW_LIMIT)]);
  return NextResponse.json({ unread, items }, { headers: { "Cache-Control": "private, no-store" } });
}
