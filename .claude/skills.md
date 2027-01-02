# Claude Skills Index — astro-snow

Load `skills/<name>/SKILL.md` only when the task matches; open `references/*` strictly on demand. Project conventions and commands live in `AGENTS.md`.

| Skill                          | When To Load                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `doccopilot-project-standards` | Feature/bugfix workflow, dependency reuse, robustness & verification gates                |
| `tla-dst-verification`         | Stateful/async/concurrent/retry/cancel/lock/cache/pipeline logic (TLA+ & seeded DST loop) |
| `software-design-philosophy`   | Module decomposition, information hiding, deep vs shallow APIs                            |
| `code-review-expert`           | Diff review, security/race audit, removal plans                                           |
| `frontend-design`              | UI/UX layout, visual craft, motion, screenshot self-check                                 |
| `vercel-react-best-practices`  | React 19 island performance, bundle size, re-renders, client waterfalls                   |
| `astro`                        | `.astro` components/pages, SSG, Content Collections, Astro CLI                            |
