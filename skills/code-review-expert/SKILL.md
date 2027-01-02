---
name: code-review-expert
description: Senior-engineer code review of git diffs focusing on SOLID/module boundaries, security risks, concurrency/state races, deletion candidates, and actionable prioritized findings.
---

# Code Review Expert

Default to review-only output unless the user explicitly asks to review and fix. Prioritize signal over ceremony.

## Severity Levels

| Level  | Meaning                                                      | Action                     |
| ------ | ------------------------------------------------------------ | -------------------------- |
| **P0** | Security vulnerability, data loss risk, correctness/race bug | Block merge                |
| **P1** | Logic defect, major coupling/SOLID issue, perf regression    | Fix before merge           |
| **P2** | Maintainability smell, missing edge-case test, minor leak    | Fix now or track follow-up |
| **P3** | Minor clarity/naming suggestion                              | Optional                   |

## Review Focus

1. **Scope**: Inspect `git status -sb`, `git diff --stat`, and `git diff` (group large diffs by feature/module; if working tree is clean, check staged changes or recent commits as appropriate).
2. **Module & SOLID Smells** (`references/solid-checklist.md` on demand): Flag shallow wrappers, cross-module information leakage, mixed concerns, and files approaching the 300-LOC cap.
3. **Removal Candidates** (`references/removal-plan.md` on demand): Flag dead code, unused exports/dependencies, and obsolete comments/docs; separate safe immediate deletions from deferred cleanups.
4. **Security & Concurrency** (`references/security-checklist.md` on demand): Check XSS/HTML sanitization, injection, secret exposure, unbounded loops/memory, and **race conditions** (TOCTOU, stale async overwrite, cancel/retry double-commit, leaked locks/listeners). When reviewing stateful/async changes, check whether invariants and seeded DST tests (`skills/tla-dst-verification/SKILL.md`) cover the failure interleavings.
5. **Code Quality** (`references/code-quality-checklist.md` on demand): Flag swallowed errors, uncleaned side effects, boundary-condition bugs, and redundant re-renders or hot-path overhead.

## Reporting & Next Steps

- Summarize scope, overall verdict (`APPROVE` / `REQUEST_CHANGES` / `COMMENT`), and prioritized findings (`P0`–`P3`) citing `file:line`, impact, and concrete fix.
- For a clean review, state what was verified and any untested residual risks.
- If review-only, close with a concise offer of concrete follow-up fixes (no forced multiple-choice interrogation); if the user already asked you to fix issues found, proceed directly.

## References (Load On Demand)

- `references/solid-checklist.md`
- `references/security-checklist.md`
- `references/code-quality-checklist.md`
- `references/removal-plan.md`
