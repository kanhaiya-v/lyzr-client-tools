# lyzr-client-tools — demo

A Next.js app that documents and demonstrates the [`lyzr-client-tools`](../../packages/lyzr-client-tools) package with **live agents**:

- **Docs** — guides for the provider, tool registry, registering tools, `createListTool`, tool payloads, executing calls, shared state, and human-in-the-loop.
- **Frontend Tool Calls** — an orchestrator agent driving client-side tools in the browser.
- **Data Query** — `createListTool` powering a real agent that filters, sorts, and paginates a dataset.

Chat runs through a same-origin proxy at [`/api/chat`](src/app/api/chat/route.ts), so your Lyzr API key stays server-side and never reaches the browser bundle.

## Run it locally

From the **repo root** (npm workspaces + Turborepo):

```bash
npm install
cp apps/demo/.env.example apps/demo/.env.local   # then fill in your Lyzr keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

See [`.env.example`](.env.example). Minimum to get chat working:

| Variable | Required | Purpose |
| --- | --- | --- |
| `LYZR_API_KEY` | ✅ | Your Lyzr API key (server-side only). |
| `LYZR_AGENT_ID` | ✅ | Default agent the examples call. |
| `LYZR_DATA_AGENT_ID` | — | Dedicated agent for the Data Query example (falls back to `LYZR_AGENT_ID`). |
| `LYZR_USER_ID` / `LYZR_SESSION_ID` | — | Optional caller / session pinning. |

Get these from [Lyzr Studio](https://studio.lyzr.ai).

## Deploy (Vercel)

This is a monorepo, so Vercel must build the app with **Root Directory = `apps/demo`** while still having access to the workspace package it imports from source. That one setting (plus "include files outside the root directory", on by default for monorepos) is all it takes.

### Command line

Run everything from the **repo root**:

```bash
npm i -g vercel        # or prefix each command with `npx`
vercel login           # authenticate your Vercel account

# First deploy — create/link the project. When prompted
# "In which directory is your code located?", answer: apps/demo
vercel

# Add the environment variables (prompts for each value; nothing is echoed).
# Repeat per target you want: production / preview / development.
vercel env add LYZR_API_KEY production
vercel env add LYZR_AGENT_ID production
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
# optional: LYZR_DATA_AGENT_ID, LYZR_USER_ID, LYZR_SESSION_ID

# Ship to production (picks up the env vars):
vercel --prod
```

The `vercel` link is stored in `.vercel/` (gitignored). After the first setup, deploying again is just `vercel --prod` (or `vercel` for a preview URL).

> Tip: to seed all vars at once from your local file, `vercel env pull` / `vercel env add` per key, or paste values when prompted. Never commit real values — only `.env.example` is tracked.

### Or via the dashboard

Import the repo, set **Root Directory → `apps/demo`** (framework auto-detects as Next.js), keep Install/Build on defaults, and add the same env vars under **Settings → Environment Variables**.

### Keeping env in sync (GitHub-deployed projects)

If the project deploys from GitHub, [`scripts/sync-vercel-env.mjs`](../../scripts/sync-vercel-env.mjs) pushes any **changed** keys from your local `apps/demo/.env.local` up to the Vercel project's **production** env, so the git-triggered build uses fresh values. A `pre-push` hook runs it automatically.

One-time setup:

```bash
# 1. A Vercel token, and the project identity (either `vercel link` once, or
#    set the two ids explicitly). Put these in your shell profile / .env, not git.
export VERCEL_TOKEN=xxxxxxxx
export VERCEL_PROJECT_ID=prj_xxx      # only if you didn't run `vercel link`
export VERCEL_ORG_ID=team_xxx         # only for team projects

# 2. Enable the committed git hook.
npm run prepare
```

Then it just works: edit `.env.local`, `git push`, and only the changed keys sync. Run it manually or preview anytime:

```bash
npm run env:sync            # sync now
npm run env:sync -- --dry-run   # show what would sync — no network, no values
```

Behavior: **adds/updates only** (never deletes a Vercel var), **never logs values**, detects changes via a local fingerprint in `.vercel/env-sync-state.json` (gitignored). With no `VERCEL_TOKEN` it skips silently, and a failed sync **warns but never blocks the push**.

## How the package is consumed here

The demo depends on `lyzr-client-tools` as a workspace package and aliases it to **source** (`../../packages/lyzr-client-tools/src`) via `tsconfig.json` `paths`, so edits to the library are picked up instantly with no rebuild. Published consumers instead get the compiled `dist` from npm.
