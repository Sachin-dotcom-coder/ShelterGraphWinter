# ADR-006: Theme v2 Rounded Shapes, Cool Winter Palette, and Simplified Screens

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
The v1 Brutalist Editorial Grid (`design.md` v1) enforced 0 px radii, pure black 1 px hairline grids, tracked 10 px / 8 px uppercase micro-labels, and multi-cell data tables on every Community screen. In testing, cold, stressed, and bilingual users needed calmer visual hierarchy, softer spacing, larger minimum text sizes (>= 12 px), sentence-case copy, and support for Hindi (Devanagari).

## Decision
1. **Tokenized Rounded Scale & Cool Winter Palette (`design.md` v2):**
   - Introduce `rounded` (`sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `full: 9999`) enforced via ESLint rule A6 so raw non-token numeric radii remain rejected.
   - Replace `#F5F5F5` / `#000000` with `#F3F7FB` frost background, `#0B2A4A` navy, `#E6F0FA` ice, `#768CA3` accessible (>= 3:1 contrast) borders, and semantic soft tints (`amber-soft`, `success-soft`, `danger-soft`).
   - Reserve `#E30613` primary red strictly for one CTA per screen, selected map marker ring, and user location dot.
2. **Typography Floor & Density:**
   - Remove 8 px (`label-uppercase-sm`), raise minimum text size to 12 px, remove forced uppercase transforms, and add `Noto Sans Devanagari` overrides (`letterSpacing: 0`, `lineHeight >= 1.5x`).
   - Introduce `useDensity()` (`comfortable` 16 px padding for Community/Responder; `compact` 12 px for Coordinator).
3. **LITE Copy Budget & 4-Step Wizard:**
   - Community Home caps at 1 hero numeral, 2 action buttons, slim 1-line prototype bar with `i` info sheet, 3 nearest shelter cards (3 facts each), and hidden filters.
   - Request flow becomes a focused 4-step wizard ending with a single-sentence location consent check + `Why?` sheet + `Send request`.

## Unchanged Safety Invariants
All non-negotiable product rules remain enforced:
- No promise implied ("Waiting to check", "Beds aren't held until confirmed").
- Color only reinforces icon + word pairs on every status, urgency, and capacity pill.
- Prototype notice stays permanently visible on Community screens.
- Explicit location consent required before submission; coarse community vs. exact private location projections remain isolated.
- Shadows, elevation, gradients, and motion animations remain banned.
