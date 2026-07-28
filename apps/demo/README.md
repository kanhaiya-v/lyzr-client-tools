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

This is a monorepo, so point Vercel at the app, not the repo root:

1. Import the repo, then set **Root Directory → `apps/demo`**. Framework auto-detects as Next.js.
2. Leave Install/Build commands on their defaults — Vercel resolves the npm workspace from the root lockfile and builds the workspace package from source.
3. Add the env vars above under **Settings → Environment Variables** (`LYZR_API_KEY`, `LYZR_AGENT_ID`, and any optional ones).

## How the package is consumed here

The demo depends on `lyzr-client-tools` as a workspace package and aliases it to **source** (`../../packages/lyzr-client-tools/src`) via `tsconfig.json` `paths`, so edits to the library are picked up instantly with no rebuild. Published consumers instead get the compiled `dist` from npm.
