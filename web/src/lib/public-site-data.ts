import { sql } from "@/lib/db";
import {
  parsePublicSite,
  publicSiteErrors,
  seedPublicSite,
  specialistsCountWarning,
  type PublicSiteDocument,
  type PublicSiteMeta,
} from "@/lib/public-site";

export type PublicSiteState = {
  draft: PublicSiteDocument;
  published: PublicSiteDocument;
  meta: PublicSiteMeta;
  warning: string | null;
};

function stamp(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) return value;
  return null;
}

function fallbackState(): PublicSiteState {
  const seed = seedPublicSite();
  return {
    draft: seed,
    published: seed,
    meta: {
      draftUpdatedAt: null,
      draftUpdatedBy: null,
      publishedAt: null,
      publishedBy: null,
      draftDiffers: false,
    },
    warning: specialistsCountWarning(seed),
  };
}

async function readRow(): Promise<Record<string, unknown> | null> {
  const db = sql();
  const rows = await db`
    SELECT draft, published, draft_updated_at, draft_updated_by, published_at, published_by
    FROM avila.public_site
    WHERE id = 1
  `;
  return rows[0] ?? null;
}

export async function getPublishedPublicSite(): Promise<PublicSiteDocument> {
  try {
    const row = await readRow();
    if (!row) return seedPublicSite();
    return parsePublicSite(row.published);
  } catch {
    return seedPublicSite();
  }
}

export async function getPublicSiteState(): Promise<PublicSiteState> {
  try {
    const row = await readRow();
    if (!row) return fallbackState();
    const draft = parsePublicSite(row.draft);
    const published = parsePublicSite(row.published);
    return {
      draft,
      published,
      meta: {
        draftUpdatedAt: stamp(row.draft_updated_at),
        draftUpdatedBy: typeof row.draft_updated_by === "string" ? row.draft_updated_by : null,
        publishedAt: stamp(row.published_at),
        publishedBy: typeof row.published_by === "string" ? row.published_by : null,
        draftDiffers: JSON.stringify(draft) !== JSON.stringify(published),
      },
      warning: specialistsCountWarning(draft),
    };
  } catch {
    return fallbackState();
  }
}

export async function getDraftPublicSite(): Promise<PublicSiteDocument> {
  const state = await getPublicSiteState();
  return state.draft;
}

export async function savePublicSiteDraft(
  document: PublicSiteDocument,
  actorId: string,
): Promise<{ error: string | null }> {
  const parsed = parsePublicSite(document);
  const errors = publicSiteErrors(parsed);
  if (errors.length > 0) return { error: errors[0] };
  const db = sql();
  await db`
    INSERT INTO avila.public_site (id, draft, published, draft_updated_at, draft_updated_by, published_at)
    VALUES (1, ${JSON.stringify(parsed)}::jsonb, ${JSON.stringify(seedPublicSite())}::jsonb, now(), ${actorId}::uuid, now())
    ON CONFLICT (id) DO UPDATE
      SET draft = EXCLUDED.draft,
          draft_updated_at = now(),
          draft_updated_by = EXCLUDED.draft_updated_by
  `;
  return { error: null };
}

export async function publishPublicSite(actorId: string): Promise<{ error: string | null }> {
  const draft = await getDraftPublicSite();
  const errors = publicSiteErrors(draft);
  if (errors.length > 0) return { error: errors[0] };
  const db = sql();
  await db`
    UPDATE avila.public_site
    SET published = draft,
        published_at = now(),
        published_by = ${actorId}::uuid
    WHERE id = 1
  `;
  return { error: null };
}

export async function discardPublicSiteDraft(actorId: string): Promise<void> {
  const db = sql();
  await db`
    UPDATE avila.public_site
    SET draft = published,
        draft_updated_at = now(),
        draft_updated_by = ${actorId}::uuid
    WHERE id = 1
  `;
}
