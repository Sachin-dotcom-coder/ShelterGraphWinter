---
version: 2
name: "WinterLink Soft Winter Mobile"
colors:
  primary: "#E30613"
  primary-pressed: "#B80510"
  on-primary: "#FFFFFF"
  navy: "#0B2A4A"
  navy-soft: "#DCE7F5"
  on-navy: "#FFFFFF"
  blue: "#1F6FEB"
  ice: "#E6F0FA"
  ice-strong: "#C9DDF2"
  amber: "#F5A623"
  amber-soft: "#FFF1D6"
  success: "#167A4C"
  success-soft: "#DDF3E7"
  danger: "#B3141B"
  danger-soft: "#FDE3E4"
  surface: "#F3F7FB"
  surface-alt: "#FFFFFF"
  surface-muted: "#E3EAF2"
  on-surface: "#0A1626"
  on-surface-variant: "#4A5B70"
  on-surface-muted: "#C9D6E4"
  border: "#768CA3"
  border-subtle: "#C9D6E4"
  border-strong: "#0B2A4A"
typography:
  display-xl:
    fontFamily: "Instrument Sans"
    fontSize: 88px
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: "Instrument Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.01em
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  card-title:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.01em
  button:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0em
  label:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.02em
  caption:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: 0em
  mono-data:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0.02em
  tab-label:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: 0.01em
rounded:
  none: 0px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  gutter: 16px
  card-padding: 16px
  card-padding-compact: 12px
  section-gap: 20px
icons:
  set: solar
  default_variant: linear
  active_variant: bold
  stroke_weight: 1.5px
  default_size: 24px
components:
  card:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  button-primary:
    backgroundColor: "{colors.primary}"
    pressedBackground: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    border: none
    boxShadow: none
    rounded: "{rounded.lg}"
    height: 52px
    paddingX: 24px
  button-secondary:
    backgroundColor: "{colors.ice}"
    pressedBackground: "{colors.ice-strong}"
    textColor: "{colors.navy}"
    typography: "{typography.button}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.lg}"
    height: 52px
    paddingX: 24px
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    border: none
    boxShadow: none
    rounded: "{rounded.md}"
    paddingX: 16px
    paddingY: 8px
  button-icon:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.navy}"
    border: none
    boxShadow: none
    rounded: "{rounded.full}"
    size: 44px
    iconSize: 20px
    pressedBackground: "{colors.ice-strong}"
  input-text:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.md}"
    height: 52px
    paddingX: 16px
    focusRingColor: "{colors.navy}"
  chip:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.full}"
    height: 40px
    paddingX: 16px
    paddingY: 8px
  chip-active:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    typography: "{typography.label}"
    borderColor: "{colors.navy}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.full}"
    height: 40px
    paddingX: 16px
    paddingY: 8px
  badge-pill:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.full}"
    paddingX: 10px
    paddingY: 4px
  avatar:
    backgroundColor: "{colors.ice}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.full}"
    size: 56px
  list-row:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.lg}"
    paddingX: "{spacing.lg}"
    paddingY: "{spacing.md}"
    gap: "{spacing.md}"
  progress-bar:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.navy}"
    border: none
    boxShadow: none
    rounded: "{rounded.full}"
    height: 8px
  top-app-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    borderColor: "{colors.border-subtle}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    height: 56px
  tab-bar:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.tab-label}"
    borderColor: "{colors.border-subtle}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.xl}"
    height: 64px
  tab-item-active:
    backgroundColor: "{colors.navy-soft}"
    textColor: "{colors.navy}"
    typography: "{typography.tab-label}"
    border: none
    boxShadow: none
    rounded: "{rounded.lg}"
  tab-item-inactive:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.tab-label}"
    border: none
    boxShadow: none
    rounded: "{rounded.lg}"
  notice-banner:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.on-surface}"
    typography: "{typography.caption}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.md}"
    minHeight: 36px
  shelter-card:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  status-timeline-step:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.lg}"
    minHeight: 56px
  bottom-sheet:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.xl}"
---

# WinterLink — Soft Winter Mobile (Theme v2)

## Overview

**Soft, calm, rounded, winter-blue. Clear sentence-case language on cool frost surfaces, built for a cold, stressed person on a budget Android phone or desktop web layout check.**

WinterLink is a cold-wave humanitarian logistics prototype with three role-based experiences in one React Native (Expo) app: **Community**, **Coordinator**, and **Responder**, with instant **English / Hindi** language switching. Theme v2 replaces the sharp hairline grid with soft-bordered rounded cards, calm navy/icy-blue accents, friendlier short copy, and spacious layouts on Community and Responder screens, while keeping Coordinator tools compact and high-precision.

**Platform note.** All styles map directly to React Native `StyleSheet` tokens generated from the YAML front matter above via `node app/scripts/gen-tokens.ts`. `duration-0` instant state changes remain enforced (no complex animations). Fonts load through `expo-font`: **Instrument Sans** (English), **Noto Sans Devanagari** (Hindi), and **JetBrains Mono** (measurements, bed counts, IDs, timestamps).

## Product-driven rules (non-negotiable)

These product safety rules override aesthetics in every screen and locale:

1. **Never imply a promise.** A new request says "Waiting to be checked", never "Help is coming". An available bed is "beds free", never "reserved". Estimates are labeled as estimates.
2. **Never rely on color alone.** Every urgency, capacity, and status state pairs a Solar icon + clear word/phrase. Color only reinforces meaning.
3. **Prototype disclaimer is always visible** on Community screens as a slim 1-line notice (`Prototype · in an emergency call local emergency services`) with an info (`i`) trigger for full details.
4. **Privacy & explicit consent.** Public and community maps show shelters only. Exact pickup coordinates require explicit user consent (`I agree`) and expire automatically; responder pickup coordinates stay hidden from public views.
5. **Truthful state.** Show pending/stale/offline/error states honestly. Never show a server success before acknowledgment.
6. **Minimum touch targets & legible type.** Touch targets are at least 48×48 dp (`IconButton` 44 px visual with `hitSlop` >= 48 dp). Critical text and all UI labels are **12 px or larger** (`label-uppercase-sm` / 8 px is removed).

## Colors & Semantic Usage

Light-mode only, cool winter-blue canvas with high-contrast text:

| Token | Hex | Intended Usage |
|---|---|---|
| `primary` | `#E30613` | Single primary action button per screen, selected map marker ring, user location dot |
| `primary-pressed` | `#B80510` | Pressed background of primary red button |
| `on-primary` | `#FFFFFF` | Text and icons on primary red button |
| `navy` | `#0B2A4A` | Headers, active chips, primary accents, progress fills, focus border |
| `navy-soft` | `#DCE7F5` | Active bottom tab pill background |
| `on-navy` | `#FFFFFF` | Text/icons on navy surfaces |
| `blue` | `#1F6FEB` | Links, informational triggers, team markers |
| `ice` | `#E6F0FA` | Secondary buttons, soft cards, slim disclaimer bar, empty-state icon circles |
| `ice-strong` | `#C9DDF2` | Pressed secondary buttons, verified/picked-up pills |
| `amber` | `#F5A623` | Attention accent icon/indicator |
| `amber-soft` | `#FFF1D6` | Waiting / needs-review pill and stale banner fill |
| `success` | `#167A4C` | Shelter open / capacity fill accent |
| `success-soft` | `#DDF3E7` | Shelter open, reserved, admitted/safe pills |
| `danger` | `#B3141B` | Error/validation borders and error text (never main CTA) |
| `danger-soft` | `#FDE3E4` | Error banners and critical urgency badge fill |
| `surface` | `#F3F7FB` | Cool winter-blue page background |
| `surface-alt` | `#FFFFFF` | Cards, inputs, bottom sheets, tab bar |
| `surface-muted` | `#E3EAF2` | Cancelled / closed muted strips and progress bar track |
| `on-surface` | `#0A1626` | Primary dark navy-ink text and headings |
| `on-surface-variant` | `#4A5B70` | Secondary metadata, timestamps, inactive tab labels |
| `border` | `#768CA3` | Accessible (>= 3:1 contrast) borders for inputs, cards, buttons, chips |
| `border-subtle` | `#C9D6E4` | Subtle internal section dividers and top bar separator |
| `border-strong` | `#0B2A4A` | Focused input ring, selected card border |

**Strict rules:** Maximum **one red primary button per screen**. Never use `primary` red for body text or errors (`danger` `#B3141B` is used for validation/error boundaries).

## Shapes (Rounded Token Scale)

Radii must always come from `@/theme/tokens` `radius.*` (ESLint A6 rejects non-token numeric radii):

| Element | Token | Radius |
|---|---|---|
| Map markers | `sm`–`md` | 8–12 px |
| Text inputs, steppers, notice banners | `md` | 12 px |
| Cards, shelter cards, buttons, active tab pill | `lg` | 16 px |
| Bottom sheets (top corners), tab bar (top corners) | `xl` | 24 px |
| Chips, segmented controls, language toggle, badges, progress bars, icon buttons | `full` | 9999 px |

## Typography & Multilingual Support

- **English:** **Instrument Sans** (`400`, `500`, `700`). Sentence case by default across buttons, labels, chips, and tabs.
- **Hindi:** **Noto Sans Devanagari** (`400`, `500`, `700`) with `letterSpacing: 0`, no forced `textTransform`, and `lineHeight >= Math.max(tokenLineHeight, fontSize * 1.5)` so vowel marks (matras) never clip.
- **Numerals & Data:** **JetBrains Mono** (`500`, Latin digits `hi-IN-u-nu-latn`) for bed fractions (`12/40`), distances (`3.2 km` / `3.2 किमी`), IDs, and timestamps.
- **Minimum size:** Every text variant is **12 px or larger** (`display-xl` 88 px hero numeral, `headline-lg` 24 px, `headline-md` 18 px, `body-md` 16 px, `button` 16 px, `card-title` 15 px, `label`/`caption`/`mono-data`/`tab-label` 12 px).

## Density

Two density presets exposed via `useDensity()`:
- **`comfortable` (Community & Responder):** `cardPadding: 16`, `rowPaddingY: 16`, `rowGap: 12`, `sectionGap: 20`. Cards show at most 3 facts (`name`, `status pill`, `distance · beds free`) with remaining details tucked under a collapsible `Details` drawer/tap.
- **`compact` (Coordinator):** `cardPadding: 12`, `rowPaddingY: 12`, `rowGap: 8`, `sectionGap: 12`. Higher data density on rounded cards, still respecting 48 dp touch targets and >= 12 px text.

## Elevation & Depth

Flat tonal hierarchy using `surface` (`#F3F7FB`), `surface-alt` (`#FFFFFF`), `ice` (`#E6F0FA`), and soft `border`s (`1px`). Shadows and Android `elevation` remain banned. Modals use a cool navy translucent scrim (`rgba(11, 42, 74, 0.4)`).

## Iconography

Solar icons (`linear` default, `bold` for active states/tabs). Every status/urgency/capacity pill pairs an icon + sentence-case label:
- Waiting to be checked (`PENDING_VERIFICATION`): `hourglass` on `amber-soft`
- Verified (`VERIFIED`): `check-circle` on `ice-strong` (`navy` text)
- Reserved (`RESERVED`): `home-2` on `success-soft`
- Picked up (`PICKED_UP`): `bus` on `ice-strong` (`navy` text)
- Admitted / safe (`ADMITTED`): `shield-check` on `success-soft`
- Cancelled (`CANCELLED`): `close-circle` on `surface-muted`
- Needs review (`NEEDS_REVIEW`): `danger-triangle` on `amber-soft`
- Shelter open: `home-2` on `success-soft`; closed: `lock-keyhole` on `surface-muted` + hatch

| Meaning | Solar icon |
|---|---|
| Shelter | `home-2` |
| Beds / capacity | `bed` |
| Family-friendly | `users-group-rounded` |
| Accessibility | `accessibility` |
| Location / pin | `map-point` |
| My location | `gps` |
| Request assistance | `hand-heart` |
| Report someone | `eye` |
| Verification queue | `checklist-minimalistic` |
| Plan / optimize | `routing-2` |
| Team / vehicle | `bus` |
| Closure | `lock-keyhole` |
| Waiting | `hourglass` |
| Verified | `check-circle` |
| Admitted / safe | `shield-check` |
| Cancelled | `close-circle` |
| Error | `danger-circle` |
| Filter | `tuning-2` |
| Stale / refresh | `refresh` |
| Warning | `danger-triangle` |

## Map Rules

- **Basemap:** Cool frosted gray roads/land with **pale icy-blue water** and muted labels so navy/red/blue markers pop clearly.
- **Markers:** Rounded square shelters (`sm`/`md`) in `navy`, selected shelter with red (`primary`) ring + larger scale, closed shelter in `surface-muted` + lock icon, responder team in `blue` (`bus`), user dot in `primary` red with soft `ice` accuracy circle.
- **Lines:** Solid 2 px line = actual route geometry; dashed 2 px line = straight-line estimate (`Route` vs `Estimate` in legend).

## Do's and Don'ts

### Do
- Pair every status, urgency, and capacity indicator with a Solar icon + clear label.
- Keep touch targets >= 48 dp and text >= 12 px.
- Use rounded tokens (`radius.sm/md/lg/xl/full`) everywhere via `@/theme/tokens`.
- Show only 1 banner at a time on Community screens (`error > offline > stale > info`).
- Use explicit `t(...)` translation keys and keep buttons <= 3 words, titles <= 5 words, notices <= 12 words.

### Don't
- Don't add drop shadows, `elevation`, gradients, or `android_ripple`.
- Don't hardcode hex literals, raw `borderRadius` numbers, or `fontWeight`/`fontFamily` in components.
- Don't exceed one red primary CTA per screen.
- Don't imply a rescue promise or show exact coordinates on public/community maps.
