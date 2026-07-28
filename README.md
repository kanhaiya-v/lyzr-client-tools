# lyzr-client-tools

Headless React bindings for building **client-side tools** that a [Lyzr](https://www.lyzr.ai) agent can call — a reactive tool registry, Standard-Schema typed parameters, the exact payloads Lyzr expects, tool-call execution, shared app state, human-in-the-loop, and a config-driven list-tool builder. The library manages tools; you own the network.

[![npm](https://img.shields.io/npm/v/lyzr-client-tools.svg)](https://www.npmjs.com/package/lyzr-client-tools)

```bash
npm install lyzr-client-tools zod
```

- 📦 **Package** → [`packages/lyzr-client-tools`](packages/lyzr-client-tools) · [README / API docs](packages/lyzr-client-tools/README.md) · [npm](https://www.npmjs.com/package/lyzr-client-tools)
- 🧪 **Demo app** → [`apps/demo`](apps/demo) — live docs + agent-powered examples ([run it locally](apps/demo/README.md))

## What's in this repo

This is a Turborepo monorepo (npm workspaces):

| Path | What it is |
| --- | --- |
| [`packages/lyzr-client-tools`](packages/lyzr-client-tools) | The publishable, framework-agnostic React package (ESM, React 19). |
| [`apps/demo`](apps/demo) | Next.js app: documentation site + `Frontend Tool Calls` and `Data Query` examples running against real Lyzr agents. |

## Quick start (using the package)

```tsx
import { LyzrClientToolsProvider, useRegisterLyzrClientTool } from "lyzr-client-tools";
import { z } from "zod";

function ThemeTools() {
  useRegisterLyzrClientTool({
    name: "set_theme",
    type: "function",
    description: "Switch the app between light and dark mode.",
    parameters: z.object({ mode: z.enum(["light", "dark"]) }),
    handler: ({ mode }) => {
      document.documentElement.dataset.theme = mode;
      return `Theme set to ${mode}.`;
    },
  });
  return null;
}
```

Full API — provider, registry, `createListTool`, shared state, and human-in-the-loop — is in the [package README](packages/lyzr-client-tools/README.md).

## Develop locally

```bash
npm install                                       # from the repo root
cp apps/demo/.env.example apps/demo/.env.local    # add your Lyzr keys
npm run dev                                        # runs the demo at http://localhost:3000
```

The demo consumes the package straight from source, so library edits show up instantly. See [`apps/demo/README.md`](apps/demo/README.md) for env vars and Vercel deploy steps.

## Release

The package is published to npm from `packages/lyzr-client-tools`:

```bash
npm run build -w lyzr-client-tools    # tsc + tsc-alias → dist/
npm publish -w lyzr-client-tools      # uses publishConfig.access = public
```

Follow semver and update the README + in-app docs in the same change (see [`AGENTS.md`](AGENTS.md)).

## License

MIT © Lyzr — see [LICENSE](LICENSE).
