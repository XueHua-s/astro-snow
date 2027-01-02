---
name: tla-dst-verification
description: Iterative TLA+ invariant modeling and single-seed Deterministic Simulation Testing (DST) for stateful, async, concurrent, retry/cancel, lock, cache, or multi-stage pipeline code. Load only when logic has non-trivial state transitions or timing races; skip pure static markup and CSS.
---

# TLA+ & DST Iterative Verification

Verify stateful modules by turning inviolable rules into executable invariants and driving agent self-repair with 100%-reproducible integer seeds inside `vitest`.

## Scope Gate

Apply this skill to modules with temporal/stateful risk—for example:

- Client stores & lifecycle controllers (`src/store/ui.ts`, `src/hooks/heading-viewport-store.ts`, `src/lib/body-scroll-lock.ts`, `src/lib/projects/live-stars.ts`, `src/lib/mermaid-enhancer/`, `src/lib/code-block-enhancer/`)
- Build/sync pipelines (`scripts/generate*.ts`: timeout, retry, cache-write idempotency)

Skip for static `.astro` templates, copy edits, or pure CSS styling.

## Iterative Verification Loop

Run this closed loop on every stateful iteration before handing off to UI/human review:

### 1. Pin State Boundaries & Invariants (TLA+ Layer)

Write 3–5 inviolable safety/liveness properties before or alongside code:

- **Terminal monotonicity**: e.g., a cancelled or disposed task never transitions to succeeded.
- **Epoch / freshness**: stale responses or timers never overwrite newer state or clear a newer task's loading flag.
- **Idempotency / ref-count bounds**: timeout-triggered retries never double-commit; nested lock ref-counts stay `>= 0` and restore cleanly on unmount/abort.

For cross-process protocols or intricate multi-actor state machines, model the state space in `.tla` using `references/state-machine-template.tla` and run `tlc` (if available) to exhaustively check reachable states. For in-process TS modules, encode the exact same predicates directly in the Vitest DST harness.

### 2. Anti-Vacuity Check (Mandatory)

Prove each invariant actually fires: inject or test a deliberately broken transition (e.g., dropping an epoch check or allowing a late callback to commit) and confirm the invariant fails on a concrete trace/seed. Never trust a green sweep whose invariant guard is unreachable or tautological.

### 3. Single-Seed Virtual-Clock DST Sweep (DST Layer)

Load `references/dst-vitest-template.ts` and bind **all** nondeterminism to one integer `seed`:

- Virtual clock & timer jitter (zero real `setTimeout` / `sleep`)
- Seeded PRNG driving random operation interleavings (`submit`, `cancel`, `retry`, `unmount`, Astro `ViewTransition` swap)
- Injected faults: out-of-order latency, packet drops, duplicate callbacks, and `504` gateway timeouts where the upstream attempt still completes late

Sweep `500–1,000+` seeds per run inside `vitest` (typically `<50 ms`).

### 4. Seed-Driven Self-Repair & Permanent Graduation

1. When any seed violates an invariant, the runner prints `{ seed, step, timeMs, invariant, trace }`.
2. Replay that exact integer `seed`, fix the state machine, and re-run the full sweep until **100% of seeds pass**.
3. **Graduate into permanent tests**: keep the DST suite in `tests/<feature>.dst.spec.ts` with any previously failing seeds pinned in an explicit regression list so `pnpm test` blocks regressions permanently.

## Reference Templates (Load On Demand)

- `references/dst-vitest-template.ts`: Copy-ready zero-dependency Mulberry32 PRNG, virtual-clock event queue, and seeded invariant sweep runner for Vitest.
- `references/state-machine-template.tla`: Minimal TLA+ state-machine safety/monotonicity template for exhaustive TLC checks.
