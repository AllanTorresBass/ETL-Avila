import { isUuid } from "@/lib/client-data";
import { sql } from "@/lib/db";
import {
  isValidMedicoLogin,
  medicoDefaultPassword,
  medicoLoginCandidate,
  suggestMedicoLoginBase,
} from "@/lib/medico-rules";
import { hashPassword } from "@/lib/password";

function iso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : null;
}

export type MedicoAccountInfo = {
  id: string;
  login: string;
  active: boolean;
  passwordChanged: boolean;
  lastLoginAt: string | null;
};

export async function getMedicoAccountForMedico(medicoId: string): Promise<MedicoAccountInfo | null> {
  if (!isUuid(medicoId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT id::text AS id, login, active, password_changed_at, last_login_at
    FROM avila.medico_account
    WHERE medico_id = ${medicoId}::uuid
  `;
  if (!row) return null;
  return {
    id: String(row.id),
    login: String(row.login),
    active: row.active === true,
    passwordChanged: row.password_changed_at != null,
    lastLoginAt: iso(row.last_login_at),
  };
}

export async function suggestMedicoLoginForId(medicoId: string): Promise<string> {
  if (!isUuid(medicoId)) return "";
  const db = sql();
  const [row] = await db`
    SELECT full_name, name_folded, merged_into
    FROM avila.medico
    WHERE id = ${medicoId}::uuid
  `;
  if (!row || row.merged_into != null) return "";
  return suggestMedicoLoginBase(
    typeof row.name_folded === "string" ? row.name_folded : null,
    typeof row.full_name === "string" ? row.full_name : null,
  );
}

async function allocateLogin(base: string): Promise<string | null> {
  if (!base) return null;
  const db = sql();
  for (let attempt = 1; attempt <= 50; attempt++) {
    const candidate = medicoLoginCandidate(base, attempt);
    if (!isValidMedicoLogin(candidate)) continue;
    const [taken] = await db`
      SELECT 1 AS n FROM avila.medico_account WHERE login = ${candidate} LIMIT 1
    `;
    if (!taken) return candidate;
  }
  return null;
}

export type CreateMedicoAccountResult =
  | { ok: true; accountId: string; login: string; initialPassword: string }
  | {
      ok: false;
      error: "exists" | "medico" | "merged" | "no_name" | "login_taken" | "no_default_password";
    };

export async function createMedicoAccount(input: {
  medicoId: string;
  createdBy: string;
}): Promise<CreateMedicoAccountResult> {
  if (!isUuid(input.medicoId)) return { ok: false, error: "medico" };
  const initialPassword = medicoDefaultPassword();
  if (!initialPassword) return { ok: false, error: "no_default_password" };

  const db = sql();
  const [medico] = await db`
    SELECT full_name, name_folded, merged_into
    FROM avila.medico
    WHERE id = ${input.medicoId}::uuid
  `;
  if (!medico) return { ok: false, error: "medico" };
  if (medico.merged_into != null) return { ok: false, error: "merged" };

  const base = suggestMedicoLoginBase(
    typeof medico.name_folded === "string" ? medico.name_folded : null,
    typeof medico.full_name === "string" ? medico.full_name : null,
  );
  if (!base) return { ok: false, error: "no_name" };

  const existing = await getMedicoAccountForMedico(input.medicoId);
  if (existing) return { ok: false, error: "exists" };

  const login = await allocateLogin(base);
  if (!login) return { ok: false, error: "login_taken" };

  try {
    const [row] = await db`
      INSERT INTO avila.medico_account (medico_id, login, password_hash, created_by)
      VALUES (
        ${input.medicoId}::uuid,
        ${login},
        ${await hashPassword(initialPassword)},
        ${input.createdBy}::uuid
      )
      RETURNING id::text AS id
    `;
    return { ok: true, accountId: String(row.id), login, initialPassword };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("medico_account_medico_id_key")) return { ok: false, error: "exists" };
    if (message.includes("medico_account_login_key")) return { ok: false, error: "login_taken" };
    throw error;
  }
}

export async function setMedicoAccountActive(accountId: string, active: boolean): Promise<void> {
  const db = sql();
  await db`UPDATE avila.medico_account SET active = ${active} WHERE id = ${accountId}::uuid`;
  if (!active) await db`DELETE FROM avila.medico_session WHERE account_id = ${accountId}::uuid`;
}

export type ResetMedicoPasswordResult =
  | { ok: true; login: string; initialPassword: string }
  | { ok: false; error: "missing" | "no_default_password" };

/** Puts the shared initial password back and closes every open session. */
export async function resetMedicoPassword(accountId: string): Promise<ResetMedicoPasswordResult> {
  const initialPassword = medicoDefaultPassword();
  if (!initialPassword) return { ok: false, error: "no_default_password" };
  const db = sql();
  const [row] = await db`SELECT login FROM avila.medico_account WHERE id = ${accountId}::uuid`;
  if (!row) return { ok: false, error: "missing" };
  await db`
    UPDATE avila.medico_account
    SET password_hash = ${await hashPassword(initialPassword)},
        password_changed_at = NULL
    WHERE id = ${accountId}::uuid
  `;
  await db`DELETE FROM avila.medico_session WHERE account_id = ${accountId}::uuid`;
  return { ok: true, login: String(row.login), initialPassword };
}

/** Reveal the initial password only while it has not been changed. */
export function revealMedicoInitialPassword(passwordChanged: boolean): string | null {
  if (passwordChanged) return null;
  return medicoDefaultPassword();
}

export async function setMedicoPassword(accountId: string, passwordHash: string): Promise<void> {
  const db = sql();
  await db`
    UPDATE avila.medico_account
    SET password_hash = ${passwordHash}, password_changed_at = now()
    WHERE id = ${accountId}::uuid
  `;
  await db`DELETE FROM avila.medico_session WHERE account_id = ${accountId}::uuid`;
}

export type MedicoCredentials = { passwordHash: string; passwordChanged: boolean };

export async function getMedicoCredentials(accountId: string): Promise<MedicoCredentials | null> {
  if (!isUuid(accountId)) return null;
  const db = sql();
  const [row] = await db`
    SELECT password_hash, password_changed_at FROM avila.medico_account WHERE id = ${accountId}::uuid
  `;
  if (!row || typeof row.password_hash !== "string") return null;
  return {
    passwordHash: row.password_hash,
    passwordChanged: row.password_changed_at != null,
  };
}

export type MedicoLoginRow = {
  id: string;
  medicoId: string;
  passwordHash: string;
  active: boolean;
  passwordChanged: boolean;
  merged: boolean;
};

export async function findMedicoByLogin(login: string): Promise<MedicoLoginRow | null> {
  const normalized = login.trim().toLowerCase();
  if (!isValidMedicoLogin(normalized)) return null;
  const db = sql();
  const [row] = await db`
    SELECT ma.id::text AS id, ma.medico_id::text AS medico_id, ma.password_hash, ma.active,
           ma.password_changed_at, m.merged_into
    FROM avila.medico_account ma
    JOIN avila.medico m ON m.id = ma.medico_id
    WHERE ma.login = ${normalized}
    LIMIT 1
  `;
  if (!row || typeof row.password_hash !== "string") return null;
  return {
    id: String(row.id),
    medicoId: String(row.medico_id),
    passwordHash: row.password_hash,
    active: row.active === true,
    passwordChanged: row.password_changed_at != null,
    merged: row.merged_into != null,
  };
}
