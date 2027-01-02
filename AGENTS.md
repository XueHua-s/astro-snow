# Repository Guidelines — astro-snow

`astro-snow` is an Astro 5 (`output: 'static'` SSG) + React 19 Islands + TypeScript 5 (`strict`) + Tailwind CSS 3 personal blog with an ACG pink-blue design system.

## Entry & Environment

- **Runtime**: Node >= 22, **`pnpm` only** (never `npm`/`npx`).
- **Skill Indexes**: `.claude/skills.md` (Claude Code) and `.agents/skills.md` (Codex CLI). Load only the minimal matching `skills/<name>/SKILL.md` on demand, and open `references/*` only when needed.
- **Astro / React Boundary**: Astro owns static layout, routing, and content composition; React islands own interactive state and side effects.

## Non-Inferable Repo Gotchas

- **Hard 300-LOC Cap**: `pnpm check` runs `scripts/check-file-lines.mjs` (`<= 300` lines on every non-test source file) before `astro check`. Split cohesive modules early instead of growing files past 300 lines.
- **Local Hook vs Cloud CI Asymmetry**: `.husky/pre-commit` enforces the full local suite (`check`, `typecheck`, `lint`, `format:check`, `test`, `test:e2e`) and `commitlint` enforces Conventional Commits on `main`. However, `.github/workflows/deploy.yml` only runs `pnpm run build:ci` before publishing—never bypass local checks (`--no-verify` / `HUSKY=0`) on real changes.
- **Actual Dependencies In Use**: Inspect `package.json` before adding libraries; prefer what the codebase actually imports (`cn` from `@/lib/utils`, `nanostores` / `@nanostores/react`, `@reactuses/core`, `dayjs`, `@floating-ui/react`, `@radix-ui/react-*`, `es-toolkit`).

## Judgment Cues (Context Engineering)

- **Code Comments (Why-Only)**: Match surrounding style. Do not add comments that restate code or log fix history (no `FIXED:` changelogs—put bug context in git commits and regression tests). Keep comments strictly for non-obvious external/browser/WebGL/engine constraints that cannot be inferred from reading the code.
- **No Living Internal Specs**: Do not commit long-lived internal Specs, Plans, or ADRs that drift from code. For novel product/UX ambiguity, align ephemerally before coding and discard the scratch notes once shipped; on multi-phase work, hand off a brief summary (goal, verified decisions, exact file paths) into a fresh session instead of compacting mid-task.
- **Stateful Verification Trigger**: Whenever adding or modifying stateful, async, concurrent, retry/cancel, lock, cache/sync, or multi-stage pipeline logic, load `skills/tla-dst-verification/SKILL.md` to run TLA+ invariant checks + single-seed DST sweeps and graduate regression seeds into `tests/*.spec.ts`.
- **Visual UI Self-Check**: When modifying UI layout, themes, diagrams, or 3D scenes, inspect rendered screenshots (light/dark/mobile) before reporting completion.

## Skill Routing

| Skill                          | Load Only When                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `doccopilot-project-standards` | General feature/bugfix work, dependency reuse, robustness & verification gates            |
| `tla-dst-verification`         | Stateful/async/concurrent/retry/cancel/cache/pipeline logic needing TLA+ & DST seed loops |
| `software-design-philosophy`   | Module boundaries, complexity reduction, deep vs shallow API design                       |
| `code-review-expert`           | Reviewing git diffs, bug triage, security/race audits, deletion candidates                |
| `frontend-design`              | UI/UX design, layout/visual polish, animation, design-token aesthetics                    |
| `vercel-react-best-practices`  | React island performance, bundle size, re-renders, client waterfalls                      |
| `astro`                        | `.astro` pages/components, SSG routing, Content Collections, Astro CLI                    |

## Commands

```bash
pnpm dev                         # Dev server
pnpm build:ci                    # check:lines + astro build
pnpm check                       # <=300 LOC check + astro check
pnpm run typecheck               # tsc --noEmit
pnpm run lint                    # ESLint 9 (type-checked)
pnpm run format:check            # Prettier check (`pnpm run format` to fix)
pnpm test                        # Vitest unit/DST suites (`tests/*.spec.ts`)
pnpm run test:e2e                # Playwright E2E (`tests/e2e/*.spec.ts`)
pnpm run test:all                # Unit + E2E
pnpm run check:lines             # <=300 LOC check only
pnpm run generate:lqips          # Build caches (also: projects / similarities / summaries)
```
