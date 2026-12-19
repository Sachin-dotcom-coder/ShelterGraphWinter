# ADR-008: Warm Paper Watercolor Mobile Design System (v3)

- **Status:** Accepted
- **Date:** 2026-12-19
- **Context:** WinterLink (`design.md` v3) shifts the visual language from crisp high-contrast Swiss grids to a calmer warm-paper surface (`#F5EFE4` / `#FBF6EC`), terracotta accents (`#C76F4A` / `#A8532F`), misty atmospheric lavender (`#B4A7CC`), Fraunces serif + Inter sans typography (with Noto Serif/Sans Devanagari for Hindi), Phosphor duotone iconography, soft elevation shadows (`boxShadow` arrays), and pre-baked `.webp` watercolor washes.
- **Decision:**
  - `scripts/gen-tokens.ts` parses `design.md` v3 YAML front matter into `src/theme/tokens.generated.ts`, enforced in CI via `npm run tokens:check`.
  - `scripts/contrast-check.ts` enforces >= 4.5:1 AA text contrast and >= 3.0:1 graphical contrast across all foreground/tint combinations (`docs/a11y-audit.md`).
  - Decorative `.webp` washes live under `app/assets/watercolor/` (each ~4-6 KB, <= 40 KB cap).
  - Setting `EXPO_PUBLIC_LOW_FX=true` disables blurs, radial/soft gradients, and multi-layer `boxShadow`s in favor of lightweight Android elevation.
- **Consequences:** All UI copy, buttons, routes, and accessibility labels remain identical to v2 while eliminating hard borders and heavy visual contrast stress.
