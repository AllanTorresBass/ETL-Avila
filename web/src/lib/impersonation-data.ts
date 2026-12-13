import { landingPath } from "@/lib/access";
import { sql } from "@/lib/db";
import { isUuid } from "@/lib/profile-rules";

export type ImpersonationError = "yo" | "inactiva" | "ya" | "impersonar";

type BeginResult = { error: ImpersonationError } | { error: null; path: string };

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function beginImpersonation(input: {
  sessionHash: string;
  subjectId: string;
}): Promise<BeginResult> {
  if (!isUuid(input.subjectId)) return { error: "impersonar" };
  const db = sql();
  const [session] = await db`
    SELECT
      s.user_id::text AS actor_id,
      s.act_as_user_id::text AS act_as_id,
      EXISTS (
        SELECT 1
        FROM avila.app_role_permission rp
        WHERE rp.role_code = u.role
          AND rp.permission_code = 'users.impersonate'
      ) AS allowed
    FROM avila.app_session s
    JOIN avila.app_user u ON u.id = s.user_id AND u.active = true
    JOIN avila.app_role r ON r.code = u.role AND r.active = true
    WHERE s.token_hash = ${input.sessionHash}
      AND s.expires_at > now()
    LIMIT 1
  `;
  const actorId = asText(session?.actor_id);
  if (!actorId) return { error: "impersonar" };
  if (session?.act_as_id) return { error: "ya" };
  if (!session?.allowed) return { error: "impersonar" };
  if (actorId === input.subjectId) return { error: "yo" };

  const [subject] = await db`
    SELECT u.active AS active, r.active AS role_active, u.role AS role
    FROM avila.app_user u
    JOIN avila.app_role r ON r.code = u.role
    WHERE u.id = ${input.subjectId}::uuid
    LIMIT 1
  `;
  if (!subject) return { error: "impersonar" };
  if (!subject.active || !subject.role_active) return { error: "inactiva" };

  const updated = await db`
    WITH switched AS (
      UPDATE avila.app_session
      SET act_as_user_id = ${input.subjectId}::uuid
      WHERE token_hash = ${input.sessionHash}
        AND user_id = ${actorId}::uuid
        AND act_as_user_id IS NULL
        AND expires_at > now()
      RETURNING user_id
    )
    INSERT INTO avila.app_impersonation_event (actor_id, subject_id, action)
    SELECT ${actorId}::uuid, ${input.subjectId}::uuid, 'start'
    FROM switched
    RETURNING actor_id::text AS actor_id
  `;
  if (!updated.length) return { error: "ya" };

  const grants = await db`
    SELECT permission_code
    FROM avila.app_role_permission
    WHERE role_code = ${asText(subject.role)}
  `;
  const permissions = grants.map((row) => asText(row.permission_code)).filter(Boolean);
  return { error: null, path: landingPath(permissions) };
}

export async function endImpersonation(input: {
  sessionHash: string;
  actorId: string;
  subjectId: string;
}): Promise<void> {
  if (!isUuid(input.actorId) || !isUuid(input.subjectId)) return;
  const db = sql();
  const updated = await db`
    WITH switched AS (
      UPDATE avila.app_session
      SET act_as_user_id = NULL
      WHERE token_hash = ${input.sessionHash}
        AND user_id = ${input.actorId}::uuid
        AND act_as_user_id = ${input.subjectId}::uuid
      RETURNING user_id
    )
    INSERT INTO avila.app_impersonation_event (actor_id, subject_id, action)
    SELECT ${input.actorId}::uuid, ${input.subjectId}::uuid, 'stop'
    FROM switched
    RETURNING actor_id::text AS actor_id
  `;
  if (!updated.length) return;
}

export async function clearImpersonationsOf(userId: string): Promise<void> {
  if (!isUuid(userId)) return;
  const db = sql();
  await db`
    WITH switched AS (
      UPDATE avila.app_session
      SET act_as_user_id = NULL
      WHERE act_as_user_id = ${userId}::uuid
      RETURNING user_id
    )
    INSERT INTO avila.app_impersonation_event (actor_id, subject_id, action)
    SELECT user_id, ${userId}::uuid, 'stop'
    FROM switched
  `;
}
