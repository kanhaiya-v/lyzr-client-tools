<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Package maintenance

When adding, changing, or removing a public feature of the `lyzr-client-tools` package (a new export, hook, factory, or a changed signature), always update in the same change:

- `packages/lyzr-client-tools/README.md` — the npm-facing docs (intro feature list + the relevant API section).
- The in-app docs under `apps/demo/src/app/docs/` and the nav in `apps/demo/src/components/layout/nav-config.ts`.

Bump `packages/lyzr-client-tools/package.json` version per semver when the change ships (minor for a new feature, patch for a fix). Treat the README as part of the feature, not a follow-up.
