# ADR-005: No-Animation / Instant-State Policy and Exceptions

- **Status:** Accepted
- **Owner:** Vishal
- **Date:** 2026-12-18

## Context
`design.md` mandates `duration-0` instant state changes, flat elevation, and no decorative motion or spinners that could imply unacknowledged progress or delay interaction on low-end Android devices.

## Decision
1. **Instant transitions (D5):** `BottomSheet` overlays, tab switches, chip toggles, and press states appear and invert immediately (`duration-0`, no `Animated` slide/fade or `android_ripple`).
2. **Loading & solving feedback:** Buttons show `WORKING…`, solver polling shows mono elapsed time (`SOLVING… 0:07`), and skeletons use flat `surface-muted` blocks without shimmer.
3. **Explicit exceptions:** Only (a) `features/lab/` deterministic playback timeline cursor updates (`H3`) and (b) `features/responder/` simulated vehicle marker position updates (`G6`) may update positions over time, enforced by ESLint `no-restricted-imports` on `Animated` / `LayoutAnimation` in `components/ui` and `features/`.
