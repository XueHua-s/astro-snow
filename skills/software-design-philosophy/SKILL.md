---
name: software-design-philosophy
description: Manage software complexity through deep modules, information hiding, and strategic design. Load when shaping module boundaries, simplifying leaky APIs, avoiding shallow wrappers, or evaluating structural trade-offs.
license: MIT
metadata:
  author: wondelai
  version: '1.1.0'
---

# Software Design Philosophy (Ousterhout Principles)

Evaluate design decisions by one question: **does this reduce or increase total system complexity** (change amplification, cognitive load, unknown unknowns)?

## Core Principles

1. **Diagnose Complexity Symptoms**: Eliminate dependencies and obscurity rather than patching symptoms. Centralize shared knowledge, make contracts explicit through types, and use precise names. See `references/complexity-symptoms.md`.
2. **Favor Deep Modules**: Aim for simple, narrow interfaces hiding substantial functionality. Avoid shallow pass-through wrappers and "classitis" (splitting tiny classes that add interfaces without hiding complexity). See `references/deep-modules.md`.
3. **Hide Information**: Encapsulate format, protocol, and lifecycle decisions inside a single module. Avoid temporal decomposition ("read / process / write" splits that leak shared formats across files). See `references/information-hiding.md`.
4. **Somewhat General-Purpose Interfaces**: Design the simplest interface covering current needs without over-specializing for one caller or exposing unnecessary config flags; pull complexity downward into the implementation. See `references/general-vs-special.md`.
5. **High-Signal Comments Only (Why, Not What)**: Align with `AGENTS.md`—skip comments that restate obvious code or narrate bugfix history (`FIXED:` logs). Add brief comments strictly for non-obvious abstractions, invariants, or external engine/browser constraints that reading the code cannot reveal. See `references/comments-as-design.md`.
6. **Strategic Over Tactical**: Avoid quick-and-dirty special-case flags that compound into permanent coupling; leave touched module boundaries slightly cleaner on every change. See `references/strategic-programming.md`.

## Quick Red-Flag Check

- Can a module's responsibility be stated in one sentence without "and"?
- Is the public interface noticeably simpler than its implementation?
- Can implementation details change without editing callers?
- Are configuration parameters pushing avoidable decisions onto callers?

## References (Load On Demand)

- `references/complexity-symptoms.md`
- `references/deep-modules.md`
- `references/information-hiding.md`
- `references/general-vs-special.md`
- `references/comments-as-design.md`
- `references/strategic-programming.md`
