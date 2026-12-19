---
name: One-off TypeScript checks
description: A pnpm workspace quirk when compiling a single API helper outside its package project.
---

When compiling an isolated API TypeScript helper for a quick runtime check, point TypeScript's `typeRoots` at that artifact's `node_modules/@types`; the root node_modules layout may not resolve `@types/node`.

**Why:** The workspace uses pnpm's package-scoped symlinks for type packages, so a standalone `tsc` invocation can fail even though the package typecheck succeeds.

**How to apply:** Prefer the package's configured typecheck. If a focused temporary compile is useful, pass the consuming artifact's `node_modules/@types` as `typeRoots`.
