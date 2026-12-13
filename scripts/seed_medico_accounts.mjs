/**
 * Create medico_portal accounts for every active, non-merged doctor without one.
 *
 * Requires MEDICO_DEFAULT_PASSWORD (min 8 chars) and DATABASE_URL_UNPOOLED in repo-root .env.
 *
 *   node scripts/seed_medico_accounts.mjs           # dry-run counts
 *   node scripts/seed_medico_accounts.mjs --apply   # insert rows
 */
import { randomBytes, scrypt } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const scryptAsync = promisify(scrypt);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { neon } = createRequire(join(root, "web/package.json"))("@neondatabase/serverless");

const LOGIN_PATTERN = /^[a-z0-9]{4,40}$/;
const LOGIN_MAX = 40;

function loadEnv(path) {
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return;
  }
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value && !process.env[key]) process.env[key] = value;
  }
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

function foldName(nameFolded, fullName) {
  const source = (nameFolded || fullName || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (!source) return "";
  const withPrefix = source.startsWith("dr") ? source : `dr${source}`;
  const base = withPrefix.slice(0, LOGIN_MAX);
  return LOGIN_PATTERN.test(base) ? base : "";
}

function loginCandidate(base, attempt) {
  if (attempt <= 1) return base.slice(0, LOGIN_MAX);
  const suffix = String(attempt);
  const head = base.slice(0, Math.max(1, LOGIN_MAX - suffix.length));
  return `${head}${suffix}`;
}

loadEnv(join(root, ".env"));
loadEnv(join(root, "web/.env.local"));

const apply = process.argv.includes("--apply");
const password = process.env.MEDICO_DEFAULT_PASSWORD?.trim() ?? "";
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!url) {
  console.error("DATABASE_URL_UNPOOLED is missing");
  process.exit(1);
}
if (password.length < 8 || password.length > 100) {
  console.error("MEDICO_DEFAULT_PASSWORD must be between 8 and 100 characters");
  process.exit(1);
}

const sql = neon(url);
const doctors = await sql`
  SELECT m.id::text AS id, m.full_name, m.name_folded
  FROM avila.medico m
  LEFT JOIN avila.medico_account ma ON ma.medico_id = m.id
  WHERE m.merged_into IS NULL AND ma.id IS NULL
  ORDER BY m.full_name
`;

const taken = new Set(
  (await sql`SELECT login FROM avila.medico_account`).map((row) => String(row.login)),
);

const plan = [];
let skippedNoName = 0;
let skippedLogin = 0;

for (const row of doctors) {
  const base = foldName(row.name_folded, row.full_name);
  if (!base) {
    skippedNoName++;
    continue;
  }
  let login = null;
  for (let attempt = 1; attempt <= 50; attempt++) {
    const candidate = loginCandidate(base, attempt);
    if (!LOGIN_PATTERN.test(candidate)) continue;
    if (!taken.has(candidate)) {
      login = candidate;
      taken.add(candidate);
      break;
    }
  }
  if (!login) {
    skippedLogin++;
    continue;
  }
  plan.push({ id: row.id, login, name: row.full_name });
}

console.log(
  JSON.stringify(
    {
      mode: apply ? "apply" : "dry-run",
      wouldCreate: plan.length,
      skippedNoName,
      skippedLogin,
      alreadyHaveAccount: doctors.length === 0 ? "(none pending)" : undefined,
    },
    null,
    2,
  ),
);

if (!apply) {
  if (plan.length > 0) {
    console.log("Sample (first 5):");
    for (const row of plan.slice(0, 5)) {
      console.log(`  ${row.login}  ${row.name}`);
    }
    console.log("Re-run with --apply to insert.");
  }
  process.exit(0);
}

const hash = await hashPassword(password);
let created = 0;
for (const row of plan) {
  await sql`
    INSERT INTO avila.medico_account (medico_id, login, password_hash, created_by)
    VALUES (${row.id}::uuid, ${row.login}, ${hash}, NULL)
  `;
  created++;
}
console.log(`Created ${created} medico portal account(s).`);