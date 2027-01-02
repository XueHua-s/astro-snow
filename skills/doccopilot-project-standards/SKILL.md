---
name: doccopilot-project-standards
description: General engineering standards for astro-snow (Astro 5 SSG + React 19 + TypeScript). Covers dependency reuse, robustness/failure-path handling, Astro/React boundaries, TLA+/DST escalation for stateful code, UI visual self-check, and verification commands.
---

# Project Engineering Standards (astro-snow)

Shared environment, repo gotchas, and commands live in `AGENTS.md`. Apply these practical engineering cues without turning small changes into ceremony.

## Core Principles

1. **Read `package.json` & Nearby Code First**: Match surrounding codebase patterns, naming, and utilities before introducing abstractions or new packages. Reuse installed libraries actually used in `src/` (`cn` from `@/lib/utils`, `nanostores`, `@reactuses/core`, `dayjs`, `@floating-ui/react`, `@radix-ui/react-*`, `es-toolkit`). If adding a new dependency, briefly justify why existing ones do not cover the need.
2. **Design for Failure Paths**: Handle null/empty inputs, invalid external data, cleanup of listeners/timers/subscriptions, and explicit degraded fallbacks—avoid silent catch-and-swallow errors or `any` leakage.
3. **Respect Boundaries & Size**: Keep Astro focused on static structure/routing and React islands on interactive state/effects. Keep non-test source files within the hard 300-line `pnpm check` limit by splitting along real information-hiding seams.
4. **Ephemeral Alignment, Zero Living Specs**: For genuinely ambiguous product/UX trade-offs, clarify concisely before coding and discard scratch notes once shipped—do not commit internal spec docs or `FIXED:` changelog comments. For long multi-phase tasks, write a short handoff note (goal, verified decisions, exact paths) and start a fresh session rather than compacting mid-task.

## Verification Escalation

- **Standard changes**: Add or update Vitest coverage (main path + at least one failure path) and run `pnpm check`, `pnpm run typecheck`, `pnpm run lint`, `pnpm test`, and `pnpm run format:check`. Run `pnpm run test:e2e` when interaction flows change.
- **Stateful / async / concurrent / retry / cache / pipeline changes**: Load `skills/tla-dst-verification/SKILL.md` to define state invariants, run single-seed DST fault sweeps inside Vitest, and pin regression seeds in `tests/*.spec.ts`.
- **UI / visual / Mermaid / 3D changes**: Visually inspect rendered screenshots (light/dark/mobile) before finishing—do not rely on text logs alone.

## References (Load On Demand)

- `references/global-prompt.md` — concise module-design reminders (for deeper API/complexity analysis, load `skills/software-design-philosophy/SKILL.md`).
