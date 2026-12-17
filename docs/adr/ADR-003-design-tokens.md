# ADR-003: Design System Source of Truth and Token Generation

- **Status:** Accepted
- **Owner:** Vishal
- **Date:** 2026-12-18

## Context
`design.md` defines the "WinterLink Editorial Grid Mono Mobile" system in YAML front matter (colors, typography, spacing, rounding, icons, and component recipes). Hand-copying CSS units (`em` letter-spacing, unitless `line-height`) into React Native `StyleSheet` invites drift and Android typography bugs.

## Decision
1. `design.md` YAML front matter is the single source of truth.
2. `app/scripts/gen-tokens.ts` parses `design.md`, resolves `{category.token}` references, strips `px` units to numbers, converts `letterSpacing` (`em * fontSize`) and `lineHeight` (unitless `* fontSize`) to absolute React Native pixel numbers, and writes `app/src/theme/tokens.generated.ts`.
3. `app/src/theme/tokens.ts` re-exports ergonomic aliases plus `overlayScrim` (`rgba(0,0,0,0.4)`).
4. `app/src/theme/typography.ts` maps weight + family tokens to explicit Android font family names (`InstrumentSans_400Regular`, `InstrumentSans_700Bold`, `JetBrainsMono_500Medium`) without setting `fontWeight`.
5. ESLint rules (`app/eslint.config.js`) forbid hex color literals outside `theme/`, non-zero `borderRadius`, shadows/elevations, `fontWeight`/`fontFamily` literals, and `android_ripple`.
