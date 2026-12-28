import { can } from "@/lib/access";
import { todayInCaracas } from "@/lib/cita-day";
import { sql } from "@/lib/db";
import { EMPTY_NAV_COUNTS, type NavCounts } from "@/lib/navigation";
import type { SessionUser } from "@/lib/session-db";

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Aggregate queue counts for the staff rail. Numbers only; a failed read returns zeros. */
export async function getNavCounts(user: SessionUser): Promise<NavCounts> {
  try {
    const db = sql();
    const day = todayInCaracas();
    const wantCitas = can(user.permissions, "citas.read");
    const wantReviews = can(user.permissions, "revision.review");

    const [solicitadas, pending, reviews] = await Promise.all([
      wantCitas
        ? db`
            SELECT count(*)::int AS n
            FROM avila.cita
            WHERE status = 'solicitada'
              AND starts_at >= (${day}::date::timestamp AT TIME ZONE 'America/Caracas')
              AND starts_at < ((${day}::date + 1)::timestamp AT TIME ZONE 'America/Caracas')
          `
        : Promise.resolve([{ n: 0 }]),
      wantCitas
        ? db`
            SELECT count(*)::int AS n
            FROM avila.estudio_orden_item i
            JOIN avila.estudio_orden o ON o.id = i.orden_id
            WHERE i.status = 'pendiente' AND o.status = 'publicada'
          `
        : Promise.resolve([{ n: 0 }]),
      wantReviews
        ? db`SELECT count(*)::int AS n FROM avila.review_item WHERE status = 'open'`
        : Promise.resolve([{ n: 0 }]),
    ]);

    return {
      citas: asCount(solicitadas[0]?.n) + asCount(pending[0]?.n),
      reviews: asCount(reviews[0]?.n),
    };
  } catch {
    return EMPTY_NAV_COUNTS;
  }
}
