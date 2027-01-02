---
name: frontend-design
description: Design and refine distinctive, production-grade frontend interfaces, layouts, visual polish, and micro-interactions while respecting existing design tokens and verifying rendered output visually.
license: Complete terms in LICENSE.txt
---

# Frontend Design

Build intentional, polished web interfaces that avoid generic boilerplate aesthetics while staying cohesive with the surrounding product.

## Design Judgment Cues

- **Context & Token Harmony**: When editing inside `astro-snow`, respect and extend its established ACG pink-blue design tokens (`src/constants/design-tokens/`, `src/styles/`, light/dark surfaces, glass materials) rather than fighting the site's identity. On greenfield pages or standalone artifacts, commit to a clear, intentional visual direction.
- **Typography & Hierarchy**: Establish clear visual contrast in scale, weight, and spacing. Match the project's configured font stack when extending existing views; avoid bland default spacing and cluttered card grids.
- **Color & Surface Depth**: Use CSS variables and deliberate surface hierarchy (dominant ground, crisp foreground contrast, restrained accent highlights) across both light and dark modes.
- **Motion & Interaction**: Prefer lightweight CSS transitions or the project's `motion` library for purposeful state transitions and reveals. Respect `prefers-reduced-motion` and keep keyboard/focus accessibility intact.
- **Spatial Composition**: Balance whitespace, alignment, and responsive breakpoints (desktop, tablet, mobile, and print when relevant) so elements never clip, wrap awkwardly, or overlap.

## Visual Verification (Required)

Text logs and unit tests miss visual regressions. Before declaring UI, layout, diagram, or 3D changes complete, render and **visually inspect screenshots** across light/dark themes and desktop/mobile viewports to catch clipping, contrast issues, broken alignment, or layout shift.
