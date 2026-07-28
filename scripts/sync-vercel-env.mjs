#!/usr/bin/env node
/**
 * Sync apps/demo/.env.local -> Vercel project environment variables (production).
 *
 * Runs on demand (`npm run env:sync`) or from the pre-push hook. Only keys whose
 * value changed since the last successful sync are pushed (a local sha-256
 * fingerprint in .vercel/env-sync-state.json, which is gitignored). Values are
 * never logged. Adds/updates only — it never deletes a Vercel variable.
 *
 * Config (all read from the environment / .vercel, never committed):
 *   VERCEL_TOKEN                    required — a Vercel access token
 *   .vercel/project.json           projectId + orgId (from `vercel link`), or:
 *   VERCEL_PROJECT_ID / VERCEL_ORG_ID   fallback when not linked locally
 *
 * No token, no project id, or no .env.local -> the script skips quietly (exit 0)
 * so contributors and CI are never blocked.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Paths are overridable (SYNC_ENV_FILE / SYNC_STATE_FILE) for testing.
const ENV_FILE = process.env.SYNC_ENV_FILE
  ? resolve(process.env.SYNC_ENV_FILE)
  : resolve(ROOT, "apps/demo/.env.local");
const STATE_FILE = process.env.SYNC_STATE_FILE
  ? resolve(process.env.SYNC_STATE_FILE)
  : resolve(ROOT, ".vercel/env-sync-state.json");
const TARGETS = ["production"];
const API = "https://api.vercel.com";

// Preview what would sync without touching the network or the state file.
const dryRun =
  process.argv.includes("--dry-run") || process.env.SYNC_DRY_RUN === "1";

const log = (msg) => console.log(`[vercel-env] ${msg}`);
const warn = (msg) => console.warn(`[vercel-env] ⚠ ${msg}`);

/** Exit 0 always — this must never block a git push. */
function skip(msg) {
  log(msg);
  process.exit(0);
}

// --- auth + project identity -------------------------------------------------
const token = process.env.VERCEL_TOKEN;
if (!token && !dryRun) skip("VERCEL_TOKEN not set — skipping env sync.");

function projectConfig() {
  const linked = resolve(ROOT, ".vercel/project.json");
  if (existsSync(linked)) {
    const j = JSON.parse(readFileSync(linked, "utf8"));
    return { projectId: j.projectId, orgId: j.orgId };
  }
  return {
    projectId: process.env.VERCEL_PROJECT_ID,
    orgId: process.env.VERCEL_ORG_ID,
  };
}
const { projectId, orgId } = projectConfig();
if (!projectId && !dryRun) {
  skip("No Vercel projectId (run `vercel link` or set VERCEL_PROJECT_ID) — skipping.");
}
// Team projects require teamId; personal accounts don't.
const teamQuery = orgId && orgId.startsWith("team_") ? `&teamId=${orgId}` : "";

// --- parse .env.local --------------------------------------------------------
function parseEnv(text) {
  const out = {};
  for (let line of text.split("\n")) {
    line = line.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("export ")) line = line.slice(7).trim();
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) out[key] = val;
  }
  return out;
}

if (!existsSync(ENV_FILE)) skip(`${ENV_FILE} not found — nothing to sync.`);
const env = parseEnv(readFileSync(ENV_FILE, "utf8"));
const keys = Object.keys(env).filter((k) => env[k] !== ""); // skip empty values

// --- diff against last sync --------------------------------------------------
const fingerprint = (k, v) => createHash("sha256").update(`${k}=${v}`).digest("hex");
const current = Object.fromEntries(keys.map((k) => [k, fingerprint(k, env[k])]));

let previous = {};
if (existsSync(STATE_FILE)) {
  try {
    previous = JSON.parse(readFileSync(STATE_FILE, "utf8")).fingerprints ?? {};
  } catch {
    /* corrupt/absent state → treat everything as changed */
  }
}
const changed = keys.filter((k) => current[k] !== previous[k]);

if (changed.length === 0) skip("env already in sync — nothing to push.");

if (dryRun) {
  log(
    `[dry-run] would push ${changed.length} key(s) to [${TARGETS.join(", ")}]: ` +
      changed.join(", ")
  );
  process.exit(0); // read-only: no network, state untouched
}

log(
  `pushing ${changed.length} changed key(s) to Vercel [${TARGETS.join(", ")}]: ` +
    changed.join(", ")
);

// --- upsert changed keys -----------------------------------------------------
async function upsert(key, value) {
  const res = await fetch(
    `${API}/v10/projects/${projectId}/env?upsert=true${teamQuery}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ key, value, type: "encrypted", target: TARGETS }),
    }
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${key}: HTTP ${res.status} ${body.slice(0, 300)}`);
  }
}

function persist(fingerprints) {
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(
    STATE_FILE,
    JSON.stringify(
      { syncedAt: new Date().toISOString(), fingerprints },
      null,
      2
    ) + "\n"
  );
}

try {
  for (const key of changed) {
    await upsert(key, env[key]);
    previous[key] = current[key]; // record per-key success (survives partial fail)
  }
  persist({ ...previous, ...current });
  log(`✓ synced ${changed.length} key(s) to production.`);
} catch (err) {
  persist(previous); // keep the keys that did succeed
  warn(`sync failed — ${err.message}`);
  warn("push will continue; Vercel env is not fully updated. Re-run `npm run env:sync`.");
  process.exit(0); // warn-but-allow
}
