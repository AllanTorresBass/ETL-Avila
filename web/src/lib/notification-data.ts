import type { Permission } from "@/lib/access";
import { sql } from "@/lib/db";
import {
  NOTIFICATION_KINDS,
  groupOf,
  isNotificationKind,
  kindsInGroup,
  type NotificationGroup,
  type NotificationKind,
} from "@/lib/notification-kinds";

export const NOTIFICATION_PAGE_SIZE = 20;
const RETENTION_DAYS = 90;
const SYNC_EVERY_MS = 5 * 60_000;

export type NotificationItem = {
  id: string;
  kind: string;
  group: NotificationGroup;
  title: string;
  body: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
};

const SELECT_ITEM = `
  n.id::text AS id,
  n.kind,
  n.title,
  n.body,
  n.href,
  n.read_at IS NOT NULL AS read,
  to_char(n.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
`;

function toItem(row: Record<string, unknown>): NotificationItem {
  const kind = String(row.kind);
  return {
    id: String(row.id),
    kind,
    group: groupOf(kind),
    title: String(row.title),
    body: typeof row.body === "string" ? row.body : null,
    href: typeof row.href === "string" ? row.href : null,
    read: row.read === true,
    createdAt: String(row.created_at),
  };
}

export async function countUnread(userId: string): Promise<number> {
  const db = sql();
  const [row] = await db`
    SELECT count(*)::int AS n FROM avila.notification
    WHERE user_id = ${userId}::uuid AND read_at IS NULL
  `;
  return typeof row?.n === "number" ? row.n : 0;
}

export async function latestNotifications(userId: string, limit = 8): Promise<NotificationItem[]> {
  const db = sql();
  const rows = await db.query(
    `SELECT ${SELECT_ITEM}
     FROM avila.notification n
     WHERE n.user_id = $1::uuid
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT $2`,
    [userId, limit],
  );
  return rows.map(toItem);
}

export async function listNotifications(
  userId: string,
  filter: { unreadOnly: boolean; group: NotificationGroup | null; page: number },
): Promise<{ rows: NotificationItem[]; total: number }> {
  const db = sql();
  const kinds = filter.group ? kindsInGroup(filter.group) : null;
  const where = `n.user_id = $1::uuid
    AND ($2::boolean = false OR n.read_at IS NULL)
    AND ($3::text[] IS NULL OR n.kind = ANY($3::text[]))`;
  const params = [userId, filter.unreadOnly, kinds];
  const [count] = await db.query(`SELECT count(*)::int AS n FROM avila.notification n WHERE ${where}`, params);
  const total = typeof count?.n === "number" ? count.n : 0;
  const rows = await db.query(
    `SELECT ${SELECT_ITEM}
     FROM avila.notification n
     WHERE ${where}
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT ${NOTIFICATION_PAGE_SIZE} OFFSET ${(Math.max(1, filter.page) - 1) * NOTIFICATION_PAGE_SIZE}`,
    params,
  );
  return { rows: rows.map(toItem), total };
}

/** Counts of unread items per group, for the filter chips. */
export async function unreadByGroup(userId: string): Promise<Record<string, number>> {
  const db = sql();
  const rows = await db`
    SELECT kind, count(*)::int AS n FROM avila.notification
    WHERE user_id = ${userId}::uuid AND read_at IS NULL
    GROUP BY kind
  `;
  const totals: Record<string, number> = {};
  for (const row of rows) {
    const group = groupOf(String(row.kind));
    totals[group] = (totals[group] ?? 0) + (typeof row.n === "number" ? row.n : 0);
  }
  return totals;
}

export async function markRead(userId: string, id: string): Promise<void> {
  const db = sql();
  await db`
    UPDATE avila.notification SET read_at = now()
    WHERE id = ${id}::uuid AND user_id = ${userId}::uuid AND read_at IS NULL
  `;
}

export async function markAllRead(userId: string, group: NotificationGroup | null): Promise<void> {
  const db = sql();
  await db.query(
    `UPDATE avila.notification SET read_at = now()
     WHERE user_id = $1::uuid AND read_at IS NULL
       AND ($2::text[] IS NULL OR kind = ANY($2::text[]))`,
    [userId, group ? kindsInGroup(group) : null],
  );
}

export async function deleteNotification(userId: string, id: string): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.notification WHERE id = ${id}::uuid AND user_id = ${userId}::uuid`;
}

export async function deleteReadNotifications(userId: string): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.notification WHERE user_id = ${userId}::uuid AND read_at IS NOT NULL`;
}

export async function disabledKinds(userId: string): Promise<NotificationKind[]> {
  const db = sql();
  const rows = await db`
    SELECT kind FROM avila.notification_preference
    WHERE user_id = ${userId}::uuid AND enabled = false
  `;
  return rows.map((row) => row.kind).filter(isNotificationKind);
}

/**
 * Saves the choices for `visible` kinds only. Locked kinds are never stored,
 * and kinds the person cannot receive are left untouched.
 */
export async function savePreferences(
  userId: string,
  visible: readonly NotificationKind[],
  enabled: ReadonlySet<NotificationKind>,
): Promise<void> {
  const db = sql();
  const changeable = visible.filter((kind) => !NOTIFICATION_KINDS[kind].locked);
  const off = changeable.filter((kind) => !enabled.has(kind));
  const on = changeable.filter((kind) => enabled.has(kind));
  await db.query(
    `DELETE FROM avila.notification_preference
     WHERE user_id = $1::uuid AND kind = ANY($2::text[])`,
    [userId, on],
  );
  await db.query(
    `INSERT INTO avila.notification_preference (user_id, kind, enabled)
     SELECT $1::uuid, k, false FROM unnest($2::text[]) AS k
     ON CONFLICT (user_id, kind) DO UPDATE SET enabled = false, updated_at = now()`,
    [userId, off],
  );
}

export type NotifyInput = {
  kind: NotificationKind;
  title: string;
  body?: string | null;
  href?: string | null;
  /** The person who caused the event, stored for context. */
  actorId?: string | null;
  /** One specific recipient. */
  userId?: string | null;
  /** Everyone whose role grants this permission. */
  permission?: Permission | null;
  /** Never notify this person, usually the actor. */
  excludeUserId?: string | null;
  dedupeKey?: string | null;
};

/**
 * Delivers one notification to each matching active person who has not opted
 * out of the kind. Safe to call twice with the same `dedupeKey`.
 */
export async function notify(input: NotifyInput): Promise<void> {
  const db = sql();
  await db`
    INSERT INTO avila.notification (user_id, kind, title, body, href, actor_id, dedupe_key)
    SELECT
      u.id,
      ${input.kind}::text,
      ${input.title.slice(0, 200)}::text,
      ${input.body ? input.body.slice(0, 500) : null}::text,
      ${input.href ?? null}::text,
      ${input.actorId ?? null}::uuid,
      ${input.dedupeKey ?? null}::text
    FROM avila.app_user u
    WHERE u.active = true
      AND (
        u.id = ${input.userId ?? null}::uuid
        OR (
          ${input.permission ?? null}::text IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM avila.app_role r
            JOIN avila.app_role_permission p ON p.role_code = r.code
            WHERE r.code = u.role AND r.active = true
              AND p.permission_code = ${input.permission ?? null}::text
          )
        )
      )
      AND u.id IS DISTINCT FROM ${input.excludeUserId ?? null}::uuid
      AND NOT EXISTS (
        SELECT 1 FROM avila.notification_preference np
        WHERE np.user_id = u.id AND np.kind = ${input.kind}::text AND np.enabled = false
      )
    ON CONFLICT DO NOTHING
  `;
}

let lastSync = 0;

/**
 * Creates reminders for appointments starting within 24 hours and prunes old
 * notifications. Runs lazily from the bell's polling request, at most once
 * every few minutes per server instance; the dedupe key makes repeats harmless.
 */
export async function syncScheduledNotifications(): Promise<void> {
  const now = Date.now();
  if (now - lastSync < SYNC_EVERY_MS) return;
  lastSync = now;
  const db = sql();
  await db`
    INSERT INTO avila.notification (user_id, kind, title, body, href, dedupe_key)
    SELECT
      u.id,
      'cita_proxima',
      'Cita en las próximas 24 horas: ' || s.full_name,
      s.when_label || ' · ' || s.place_label,
      '/citas/' || s.id,
      'cita_proxima:' || s.id || ':' || s.start_epoch
    FROM (
      SELECT
        c.id::text AS id,
        c.created_by,
        p.full_name,
        to_char(c.starts_at AT TIME ZONE 'America/Caracas', 'DD/MM "a las" HH24:MI') AS when_label,
        CASE c.place WHEN 'hogar' THEN 'En el Hogar' ELSE 'En Consultorio' END AS place_label,
        extract(epoch FROM c.starts_at)::bigint::text AS start_epoch
      FROM avila.cita c
      JOIN avila.person p ON p.id = c.person_id
      WHERE c.status IN ('solicitada', 'confirmada')
        AND c.starts_at > now()
        AND c.starts_at <= now() + interval '24 hours'
    ) s
    JOIN avila.app_user u ON u.active = true AND (
      u.id = s.created_by
      OR EXISTS (
        SELECT 1
        FROM avila.app_role r
        JOIN avila.app_role_permission rp ON rp.role_code = r.code
        WHERE r.code = u.role AND r.active = true AND rp.permission_code = 'citas.manage'
      )
    )
    WHERE NOT EXISTS (
      SELECT 1 FROM avila.notification_preference np
      WHERE np.user_id = u.id AND np.kind = 'cita_proxima' AND np.enabled = false
    )
    ON CONFLICT DO NOTHING
  `;
  await db.query(`DELETE FROM avila.notification WHERE created_at < now() - ($1 || ' days')::interval`, [
    String(RETENTION_DAYS),
  ]);
}
