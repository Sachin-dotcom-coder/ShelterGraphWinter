# Accessibility & Contrast Audit (Warm Paper v3)

## Color Contrast Ratios
Measured using WCAG 2.1 relative luminance formula against `design.md` v3 tokens via `node app/scripts/contrast-check.ts`:

| Pair | Foreground | Background | Ratio | Threshold | Status |
|---|---|---|---|---|---|
| on-surface / surface | `#2A2622` (`on-surface`) | `#F5EFE4` (`surface`) | 13.12 : 1 | >= 4.5:1 | Pass |
| on-surface / surface-alt | `#2A2622` (`on-surface`) | `#FBF6EC` (`surface-alt`) | 13.94 : 1 | >= 4.5:1 | Pass |
| on-surface-variant / surface | `#6B5F55` (`on-surface-variant`) | `#F5EFE4` (`surface`) | 5.41 : 1 | >= 4.5:1 | Pass |
| on-surface-variant / surface-alt | `#6B5F55` (`on-surface-variant`) | `#FBF6EC` (`surface-alt`) | 5.75 : 1 | >= 4.5:1 | Pass |
| on-surface-muted / surface | `#74685D` (`on-surface-muted`) | `#F5EFE4` (`surface`) | 4.73 : 1 | >= 4.5:1 | Pass |
| on-primary / primary-strong | `#FFFFFF` (`on-primary`) | `#A8532F` (`primary-strong`) | 5.33 : 1 | >= 4.5:1 | Pass |
| primary-strong / surface-alt | `#A8532F` (`primary-strong`) | `#FBF6EC` (`surface-alt`) | 4.94 : 1 | >= 4.5:1 | Pass |
| positive-ink / tint-positive (over cream) | `#566B49` (`positive-ink`) | `#e8e8d8` (`tint-positive`) | 4.72 : 1 | >= 4.5:1 | Pass |
| heavy-ink / tint-heavy (over cream) | `#4F5E6D` (`heavy-ink`) | `#e6e4de` (`tint-heavy`) | 5.24 : 1 | >= 4.5:1 | Pass |
| warm-ink / tint-warm (over cream) | `#8A5546` (`warm-ink`) | `#eee2d8` (`tint-warm`) | 4.76 : 1 | >= 4.5:1 | Pass |
| atmospheric-ink / tint-atmospheric (over cream) | `#66598A` (`atmospheric-ink`) | `#ede6e6` (`tint-atmospheric`) | 5.08 : 1 | >= 4.5:1 | Pass |
| on-surface-variant / tint-alert (over cream) | `#6B5F55` (`on-surface-variant`) | `#f2e2d6` (`tint-alert`) | 4.90 : 1 | >= 4.5:1 | Pass |
| alert / tint-alert (icon/non-text UI) | `#B5523B` (`alert`) | `#f2e2d6` (`tint-alert`) | 3.93 : 1 | >= 3.0:1 | Pass |
| on-primary / primary (icon-only FAB) | `#FFFFFF` (`on-primary`) | `#C76F4A` (`primary`) | 3.62 : 1 | >= 3.0:1 | Pass |

## Non-Color, Touch Target, and Multilingual Accessibility Compliance
- Every status (`StatusBadge`), urgency (`UrgencyBadge`), and capacity indicator (`ShelterCard` + `ProgressBar`) pairs a Phosphor duotone icon + concise label.
- Primary terracotta (`#C76F4A`) is used for non-text icons/markers/FAB; all text and labeled primary buttons use AA-passing `primary-strong` (`#A8532F`). Errors use `alert` (`#B5523B`) with `tint-alert` and a `warning-circle` icon.
- Interactive elements (`ButtonPrimary`, `ButtonSecondary`, `ButtonText`, `ChipStrip`, `Stepper`, `Checkbox`, `TabBar`, `LanguageToggle`) maintain >= 48 dp touch targets (`IconButton` 44 px visual with `hitSlop >= 4` -> >= 48 dp target).
- Readable text is >= 12 px (interactive chips >= 11 px; 10 px eyebrows are decorative only). Hindi uses Noto Serif Devanagari and Noto Sans Devanagari with `letterSpacing: 0`, `italic: false`, and `lineHeight >= fontSize * 1.55`.
- Bottom sheet focus moves safely to the sheet title via `focusForScreenReader`.
- Responder pickup screen enables `expo-screen-capture` `usePreventScreenCapture()` (`FLAG_SECURE` on Android).
