# Accessibility & Contrast Audit (J3)

## Color Contrast Ratios
Measured using WCAG 2.1 relative luminance formula against `design.md` tokens:

| Foreground | Background | Ratio | Threshold | Status |
|---|---|---|---|---|
| `#000000` (`on-surface`) | `#F5F5F5` (`surface`) | 19.37 : 1 | ≥ 4.5:1 | Pass |
| `#000000` (`on-surface`) | `#FFFFFF` (`surface-alt`) | 21.00 : 1 | ≥ 4.5:1 | Pass |
| `#000000` (`on-surface`) | `#E5E5E5` (`surface-muted`) | 16.75 : 1 | ≥ 4.5:1 | Pass |
| `#666666` (`on-surface-variant`) | `#F5F5F5` (`surface`) | 5.29 : 1 | ≥ 4.5:1 | Pass |
| `#666666` (`on-surface-variant`) | `#FFFFFF` (`surface-alt`) | 5.74 : 1 | ≥ 4.5:1 | Pass |
| `#666666` (`on-surface-variant`) | `#E5E5E5` (`surface-muted`) | 4.58 : 1 | ≥ 4.5:1 | Pass |
| `#FFFFFF` (`on-primary`) | `#E30613` (`primary`) | 4.94 : 1 | ≥ 4.5:1 | Pass |
| `#F5F5F5` (`surface`) | `#000000` (`on-surface` inverted) | 19.37 : 1 | ≥ 4.5:1 | Pass |

## Non-Color & Touch Target Compliance
- Every status (`StatusBadge`), urgency (`UrgencyBadge`), and capacity indicator (`ShelterCard` + `ProgressBar` required `valueLabel`) pairs an icon + text/mono value.
- Red (`#E30613`) is strictly reserved for the single primary CTA per screen, selected map marker, user location dot, and pressed-state inversion.
- Interactive elements (`ButtonPrimary`, `ButtonSecondary`, `ButtonText`, `ChipStrip`, `Stepper`, `Checkbox`, `TabBar` items) enforce `minHeight >= 48` and `minWidth >= 48` (`IconButton` visual 40px with `hitSlop={4}` -> 48dp hit target).
- Critical text (`status`, `urgency`, `consent`, `errors`) uses `>= 10px` (`labelUppercase`, `monoData`, `bodyMd`). `labelUppercaseSm` (8px) is restricted to secondary grid captions.
- Responder pickup screen enables `expo-screen-capture` `usePreventScreenCapture()` (`FLAG_SECURE` on Android).
