# Accessibility & Contrast Audit (Theme v2 / THEME-6)

## Color Contrast Ratios
Measured using WCAG 2.1 relative luminance formula against `design.md` v2 tokens via `node app/scripts/contrast-check.ts`:

| Pair | Foreground | Background | Ratio | Threshold | Status |
|---|---|---|---|---|---|
| on-surface / surface | `#0A1626` (`on-surface`) | `#F3F7FB` (`surface`) | 16.88 : 1 | >= 4.5:1 | Pass |
| on-surface / surface-alt | `#0A1626` (`on-surface`) | `#FFFFFF` (`surface-alt`) | 18.17 : 1 | >= 4.5:1 | Pass |
| on-surface-variant / surface | `#4A5B70` (`on-surface-variant`) | `#F3F7FB` (`surface`) | 6.46 : 1 | >= 4.5:1 | Pass |
| on-surface-variant / surface-alt | `#4A5B70` (`on-surface-variant`) | `#FFFFFF` (`surface-alt`) | 6.95 : 1 | >= 4.5:1 | Pass |
| on-surface / ice | `#0A1626` (`on-surface`) | `#E6F0FA` (`ice`) | 15.76 : 1 | >= 4.5:1 | Pass |
| on-surface / amber-soft | `#0A1626` (`on-surface`) | `#FFF1D6` (`amber-soft`) | 16.27 : 1 | >= 4.5:1 | Pass |
| on-surface / success-soft | `#0A1626` (`on-surface`) | `#DDF3E7` (`success-soft`) | 15.62 : 1 | >= 4.5:1 | Pass |
| on-surface / danger-soft | `#0A1626` (`on-surface`) | `#FDE3E4` (`danger-soft`) | 14.96 : 1 | >= 4.5:1 | Pass |
| white / primary | `#FFFFFF` (`on-primary`) | `#E30613` (`primary`) | 4.88 : 1 | >= 4.5:1 | Pass |
| white / navy | `#FFFFFF` (`on-navy`) | `#0B2A4A` (`navy`) | 14.54 : 1 | >= 4.5:1 | Pass |
| white / blue | `#FFFFFF` (`on-primary`) | `#1F6FEB` (`blue`) | 4.63 : 1 | >= 4.5:1 | Pass |
| navy / ice-strong | `#0B2A4A` (`navy`) | `#C9DDF2` (`ice-strong`) | 10.46 : 1 | >= 4.5:1 | Pass |
| navy / ice | `#0B2A4A` (`navy`) | `#E6F0FA` (`ice`) | 12.61 : 1 | >= 4.5:1 | Pass |
| navy / navy-soft | `#0B2A4A` (`navy`) | `#DCE7F5` (`navy-soft`) | 11.63 : 1 | >= 4.5:1 | Pass |
| danger / danger-soft | `#B3141B` (`danger`) | `#FDE3E4` (`danger-soft`) | 5.70 : 1 | >= 4.5:1 | Pass |
| border / surface | `#768CA3` (`border`) | `#F3F7FB` (`surface`) | 3.22 : 1 | >= 3.0:1 | Pass |
| border / surface-alt | `#768CA3` (`border`) | `#FFFFFF` (`surface-alt`) | 3.47 : 1 | >= 3.0:1 | Pass |

## Non-Color, Touch Target, and Multilingual Accessibility Compliance
- Every status (`StatusBadge`), urgency (`UrgencyBadge`), and capacity indicator (`ShelterCard` + `ProgressBar`) pairs a Solar icon + concise text/mono label.
- Primary red (`#E30613`) is reserved for the single primary CTA per screen, selected map marker ring, and user location dot. Errors and validation states use darker `danger` (`#B3141B`) with `danger-soft` backgrounds and a `danger-circle` / `danger-triangle` icon.
- Interactive elements (`ButtonPrimary`, `ButtonSecondary`, `ButtonText`, `ChipStrip`, `Stepper`, `Checkbox`, `TabBar`, `LanguageToggle`) enforce `minHeight >= 48` and `minWidth >= 48` (`IconButton` 44 px visual with `hitSlop >= 4` -> >= 48 dp target).
- Minimum font size is **12 px** across every typography token (`label`, `caption`, `monoData`, `tabLabel`). Hindi uses Noto Sans Devanagari with `letterSpacing: 0` and `lineHeight >= fontSize * 1.5`.
- Bottom sheet focus moves safely to the sheet title via `focusForScreenReader` (web DOM `.focus()` with `tabIndex={-1}`, Android/iOS `AccessibilityInfo.setAccessibilityFocus`).
- TalkBack reads Hindi cleanly when a Hindi TTS voice is installed on the Android device; numeric values use Latin digits (`hi-IN-u-nu-latn`) in JetBrains Mono.
- Responder pickup screen enables `expo-screen-capture` `usePreventScreenCapture()` (`FLAG_SECURE` on Android).
