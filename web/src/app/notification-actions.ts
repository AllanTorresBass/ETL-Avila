"use server";

import { markAllRead, markRead } from "@/lib/notification-data";
import { isUuid } from "@/lib/profile-rules";
import { getCurrentUser } from "@/lib/session";

export async function markNotificationRead(id: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isUuid(id)) return;
  await markRead(user.id, id);
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await markAllRead(user.id, null);
}
