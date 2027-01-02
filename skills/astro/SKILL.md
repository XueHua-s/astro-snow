---
name: astro
description: Build and maintain Astro 5 components, pages, static site generation (SSG), islands architecture, Content Collections, and Astro CLI workflows. Load when editing .astro files, routing, or astro.config.mjs.
license: MIT
metadata:
  authors: 'Astro Team'
  version: '0.1.0'
---

# Astro Usage Guide

Consult [docs.astro.build](https://docs.astro.build) (or `https://docs.astro.build/llms.txt`) for up-to-date Astro 5 API details.

## Repo Context (`astro-snow`)

- **Output mode**: Static Site Generation (`output: 'static'` in `astro.config.mjs`). Do not introduce SSR adapters or server-only endpoints unless explicitly requested.
- **Package manager**: Always use **`pnpm`** (never `npx`).
- **Islands boundary**: Keep `.astro` files for static markup, Content Collections queries, routing, and layout composition; hydrate React islands (`client:load`, `client:visible`, `client:idle`) only where client interactivity is required.
- **ViewTransitions**: Re-initialize or cleanly tear down DOM listeners/enhancers across `astro:page-load` / `astro:before-swap` / `astro:before-preparation` lifecycle hooks to prevent duplicate bindings or stale theme attributes.

## CLI Commands (`pnpm`)

- `pnpm dev` — start Astro dev server
- `pnpm check` — run `check:lines` (`<=300` LOC) + `astro check`
- `pnpm build:ci` — run `check:lines` + `astro build`
- `pnpm exec astro sync` — regenerate `.astro/` content-collection TypeScript types after changing `src/content/config.ts` or integrations
- `pnpm exec astro add <integration>` — add an Astro integration (re-run `pnpm exec astro sync` afterward)

## Resources

- [Astro Docs](https://docs.astro.build)
- [Content Collections](https://docs.astro.build/en/guides/content-collections/)
- [Islands Architecture](https://docs.astro.build/en/concepts/islands/)
- [View Transitions](https://docs.astro.build/en/guides/view-transitions/)
