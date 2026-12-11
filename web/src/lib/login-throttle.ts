import { sql } from "@/lib/db";
import { LOGIN_WINDOW_MINUTES, isThrottled } from "@/lib/login-throttle-rules";

/**
 * Records this attempt first, then counts the window including it, so parallel guesses
 * cannot all pass the check before any of them is counted.
 */
export async function registerLoginAttempt(email: string, ip: string): Promise<{ blocked: boolean }> {
  const db = sql();
  const emailKey = email.slice(0, 254);
  await db`DELETE FROM avila.login_attempt WHERE attempted_at < now() - interval '1 day'`;
  await db`INSERT INTO avila.login_attempt (email_key, ip) VALUES (${emailKey}, ${ip})`;
  const [row] = await db`
    SELECT
      count(*) FILTER (WHERE email_key = ${emailKey})::int AS by_email,
      count(*) FILTER (WHERE ip = ${ip})::int AS by_ip
    FROM avila.login_attempt
    WHERE attempted_at > now() - make_interval(mins => ${LOGIN_WINDOW_MINUTES})
  `;
  return { blocked: isThrottled({ byEmail: Number(row?.by_email ?? 0), byIp: Number(row?.by_ip ?? 0) }) };
}

export async function clearLoginAttempts(email: string): Promise<void> {
  const db = sql();
  await db`DELETE FROM avila.login_attempt WHERE email_key = ${email.slice(0, 254)}`;
}
