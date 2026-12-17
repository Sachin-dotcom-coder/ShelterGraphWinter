---
version: 1
name: "WinterLink Editorial Grid Mono Mobile"
colors:
  primary: "#E30613"
  on-primary: "#FFFFFF"
  surface: "#F5F5F5"
  surface-alt: "#FFFFFF"
  surface-muted: "#E5E5E5"
  on-surface: "#000000"
  on-surface-variant: "#666666"
  on-surface-muted: "#D4D4D4"
  border: "#000000"
  accent-warm: "#0A0A0A"
typography:
  display-xl:
    fontFamily: "Instrument Sans"
    fontSize: 144px
    fontWeight: 700
    lineHeight: 0.8
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: "Instrument Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.01em
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0em
  card-title:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.01em
  label-uppercase:
    fontFamily: "Instrument Sans"
    fontSize: 10px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.1em
  label-uppercase-sm:
    fontFamily: "Instrument Sans"
    fontSize: 8px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.1em
  caption:
    fontFamily: "Instrument Sans"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.05em
  mono-data:
    fontFamily: "JetBrains Mono"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.05em
  tab-label:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: 0.1em
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  card-padding: 16px
  section-gap: 24px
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
    rounded: "{rounded.none}"
    padding: "{spacing.card-padding}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-uppercase}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
    height: 48px
    paddingX: 24px
  button-secondary:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    height: 48px
    paddingX: 24px
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
    paddingX: 16px
    paddingY: 8px
  button-icon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
    size: 40px
    iconSize: 20px
    pressedBackground: "{colors.primary}"
  input-text:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    height: 44px
    paddingX: 16px
    focusRingColor: "{colors.primary}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    paddingX: 24px
    paddingY: 12px
  chip-active:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    paddingX: 24px
    paddingY: 12px
  badge-pill:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    typography: "{typography.mono-data}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    paddingX: 8px
    paddingY: 4px
  avatar:
    backgroundColor: "{colors.surface-muted}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    size: 56px
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
    paddingX: "{spacing.md}"
    paddingY: "{spacing.md}"
    gap: "{spacing.md}"
  progress-bar:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
    height: 8px
  top-app-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    height: 56px
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.tab-label}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    height: 64px
  tab-item-active:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.tab-label}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
  tab-item-inactive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.tab-label}"
    border: none
    boxShadow: none
    rounded: "{rounded.none}"
  notice-banner:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    minHeight: 32px
  shelter-card:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
    padding: "{spacing.card-padding}"
  status-timeline-step:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-uppercase}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    rounded: "{rounded.none}"
    minHeight: 56px
  bottom-sheet:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    borderColor: "{colors.border}"
    borderWidth: 1px
    boxShadow: none
    rounded: "{rounded.none}"
---

# WinterLink — Editorial Grid Mono Mobile

## Overview

**Brutalist editorial. Hairline-grid. Hot-red accent on bone white. Built for a cold, stressed person on a cheap Android phone.**

WinterLink is a cold-wave humanitarian logistics prototype with three role-based experiences in one React Native (Expo) app: **Community**, **Coordinator** and **Responder**. This system keeps the Editorial Grid Mono look exactly (same fonts, same palette, same zero-radius hairline grid) and defines the pages, components and rules WinterLink needs.

The mood shifts from "exhibition catalog" to **emergency wayfinding signage**: every screen is a system of hairline cells, oversized numerals carry the most important number on the screen (beds open, group size, queue length), and tracked-out uppercase labels read like station signage. Calm, legible, unambiguous. Nothing decorative, and nothing that implies a promise the system cannot keep.

**Platform note.** The component recipes below were written as HTML/Tailwind. WinterLink is React Native, so implement them with `StyleSheet` or NativeWind using the same tokens. Mapping: `hover:` becomes pressed state (`Pressable` `pressed`), `border border-black` becomes `borderWidth: 1` with `borderColor: '#000'`, and `duration-0` means no animation on state changes. Fonts load through `expo-font` (Instrument Sans, JetBrains Mono).

## Product-driven rules (these override aesthetics)

These come from the WinterLink engineering plan and win any conflict with the visual rules.

1. **Never imply a promise.** A submitted request shows `PENDING VERIFICATION`, never a "help is on the way" animation. An available bed is "available", never "reserved". Estimates are labelled estimates.
2. **Never rely on color alone.** Urgency, capacity and status always pair an icon and a text label. Red is an action color, not a meaning color. Urgency is carried by text, icon and inversion.
3. **Prototype disclaimer is always visible** on Community screens (see `notice-banner`): "PROTOTYPE · SYNTHETIC DATA · IN A REAL EMERGENCY CALL LOCAL EMERGENCY SERVICES".
4. **Privacy by design.** Public and community maps show shelters only. Exact pickup coordinates appear only to the assigned responder and authorized coordinators. Analytical layers are coarse and never reveal individuals.
5. **Truthful state.** Show stale/pending/offline states explicitly. Never show a server-side success before acknowledgment.
6. **Minimum sizes for critical content.** `label-uppercase-sm` (8px) is for non-critical micro-metadata only (e.g. "UPDATED 14:02"). Anything the user must act on or understand (status, urgency, consent text, errors) uses 10px or larger. Body copy is 16px. Touch targets are at least 48×48px: icon buttons are 40px visually but get a 48px hit area.

## Colors

Light-mode only. Palette unchanged and severely restricted.

- `{colors.surface}` (#F5F5F5): dominant page background.
- `{colors.surface-alt}` (#FFFFFF): inputs, cards, shelter cards, bottom sheets.
- `{colors.surface-muted}` (#E5E5E5): section strips, progress tracks, notice banners, disabled states.
- `{colors.on-surface}` (#000000): text, icons, and every grid border.
- `{colors.on-surface-variant}` (#666666): metadata, "last updated" lines, attribution.
- `{colors.primary}` (#E30613): **action and location only.**

**Red in WinterLink is reserved for:**
- The single primary CTA per screen (REQUEST ASSISTANCE, SUBMIT REQUEST, APPROVE PLAN, MARK PICKED UP, CONFIRM CLOSURE).
- The *selected* map marker and the user's own location pin.
- Pressed-state inversion.

**Red is never used for:** urgency levels, errors, closed shelters, warnings, or status text. Those use black inversion, hatching, icons and words (see Status & Urgency). A card, header or tab is never red.

## Typography

Fonts unchanged: **Instrument Sans** (everything), **JetBrains Mono** (all numerals that measure something), **Playfair Display** as an editorial fallback only (unused by default).

WinterLink role guide:

| Token | WinterLink use |
|---|---|
| `display-xl` (144px) | Hero numerals: beds open on Community Home, request position/step on My Request, queue count on Coordinator, group size on a Responder task |
| `headline-lg` | Screen titles, shelter name on detail, "REQUEST RECEIVED" |
| `headline-md` / `card-title` | Shelter card titles, queue row titles, assignment titles |
| `body-md` | Explanations, consent text, solver reasons, disclaimers (justified, hyphenated except consent text, which is left-aligned for readability) |
| `label-uppercase` | Buttons, kickers, tab labels, statuses, urgency labels, form labels |
| `label-uppercase-sm` | Non-critical micro-metadata only |
| `mono-data` | Beds `12/40`, distance `3.2 KM`, ETA `14 MIN`, IDs `SH-014`, timestamps, versions, solver runtime |
| `caption` | Sources, provenance ("ROUTE: AMAZON LOCATION"), freshness |

Weight strategy unchanged: 700 for chrome, 400 for body.

## Spacing & Layout

Dense, gridded, edge-to-edge. 16px gutters, hairline-divided cells, no empty-space sections. Scroll screens use full-bleed rows. Map screens use a full-bleed map with a hairline-bordered bottom sheet. Keep the bottom tab bar clear of the Android gesture area (the 20px bottom filler from the original spec stays).

## Elevation & Depth

Flat. No shadows. Map overlays and bottom sheets are separated by a 1px black hairline only. Hierarchy: border, tonal layer, inversion, then red.

## Shapes

Zero radius everywhere. `rounded.full` is allowed only inside map content (the user's location dot and accuracy circle).

## Iconography

Solar set, `linear` default and `bold` for active or inverted cells. `currentColor` only. Icon vocabulary for WinterLink:

| Meaning | Solar icon (linear) |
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
| Stale / refresh | `refresh` |
| Offline | `wi-fi-router-minimalistic` (with strike line via text label `OFFLINE`) |
| Simulation | `test-tube` |
| Warning | `danger-triangle` |

## Screens

All screens use `top-app-bar` and `tab-bar`. Tab bars are role-specific.

### Role navigation

| Role | Tabs (icon + label) |
|---|---|
| Community | SHELTERS · REQUEST · MY STATUS |
| Coordinator | QUEUE · MAP · PLAN · SHELTERS (4-column grid) |
| Responder | TASKS · MAP · ME |

A role chip sits in the app bar's right cell (`COMMUNITY`, `COORDINATOR`, `RESPONDER`) so the user always knows which console they are in. The Resilience Lab (simulation) is reached from Coordinator, marked with a `SIMULATION` strip (see below).

---

### COMMUNITY

#### C1 · Home (Shelters)
- `notice-banner` at the top: prototype disclaimer (always visible, not dismissible).
- **Hero block:** `display-xl` numeral for total open beds nearby, with the kicker `BEDS AVAILABLE NEARBY` and a `caption` line `UPDATED 14:02 · NOT A RESERVATION`.
- **Action strip (2 cells, full-bleed):** left `button-primary` REQUEST ASSISTANCE (the screen's one red element), right `button-secondary` REPORT SOMEONE.
- **Current request card** (only if one exists): `shelter-card`-style cell with status label and a `badge-pill` ID, tapping opens My Status.
- **Map/List toggle:** contiguous `chip` strip `MAP | LIST`.
- **Filter + sort strip:** chips `FAMILY` `ACCESSIBLE` and a sort chip `NEAREST | FASTEST`.
- Shelter list below (or map above, depending on toggle).

#### C2 · Shelter map
- Full-bleed grayscale map. Shelter markers are black squares with a `home-2` icon, selected shelter is red. User's location is a red dot with a black-outlined accuracy circle.
- Tap a marker and a `bottom-sheet` slides up with the shelter card (see Shelter card below).
- Bottom-right: control column of stacked `button-icon` (locate me, recenter, layers), cells separated by hairlines.
- Footer attribution line (`caption`): map provider and data attribution.

#### C3 · Location confirmation
- Map (top half) with a draggable pin. Pin is red.
- Data grid (2×2, hairline cells): `ACCURACY ±18 M` · `CAPTURED 14:02` · `SOURCE GPS | MANUAL PIN` · `SHARED WITH COORDINATORS`.
- Consent block: `headline-md` "WHO CAN SEE THIS" + `body-md` plain-language text: exact pickup coordinates are visible only to verified coordinators and the assigned responder, used only for this request, and expire automatically.
- Explicit consent control: a full-width row with an empty square checkbox (black hairline, inverts black when checked) labelled `I AGREE TO SHARE MY EXACT LOCATION`.
- CTA `button-primary` CONFIRM LOCATION, **disabled (muted)** until consent is checked.
- Denied or unavailable GPS: replace the accuracy grid with `GPS UNAVAILABLE` and a prominent `button-secondary` DROP A PIN MANUALLY.
- Report mode (about another person): copy changes to "APPROXIMATE LOCATION ONLY" and the pin snaps to a coarse cell. No photo or name fields.

#### C4 · Request form
- Segmented chips `FOR ME | FOR SOMEONE ELSE` (maps to SELF / COMMUNITY).
- Fields (`input-text`, all uppercase labels): `GROUP SIZE` (stepper, integer, min 1), `REQUIREMENTS` (multi-select chips: FAMILY, ACCESSIBILITY, MEDICAL ATTENTION, PET), `I CAN TRAVEL MYSELF` (toggle chip, optional).
- No urgency field. A line explains: `URGENCY IS SET BY A COORDINATOR AFTER VERIFICATION`.
- Review step: 2×N data grid summarizing everything, then `button-primary` SUBMIT REQUEST.
- Errors appear inline in a `notice-banner` (icon + text), never red-only.

#### C5 · Request submitted / My Status
- **Hero numeral:** step counter `02/05` in `display-xl` with the status name in `headline-lg` below, e.g. `PENDING VERIFICATION`.
- **Truthful copy** (`body-md`) under the hero:
  - PENDING VERIFICATION: "A coordinator will review your request. This is not yet a rescue or a reservation."
  - VERIFIED: "Your request is verified and waiting for a placement."
  - RESERVED: "A place is reserved for you at [SHELTER]. A team may be assigned."
  - PICKED UP / ADMITTED: self-explanatory plus time.
- **Status timeline** (see component): five steps `PENDING VERIFICATION → VERIFIED → RESERVED → PICKED UP → ADMITTED`. Self-travel hides PICKED UP.
- Cancelled or needs-review messages from coordinators appear above the timeline in a `notice-banner`.
- Bottom row: `button-secondary` REFRESH with a `caption` `LAST SYNCED 14:03`. When data is stale or offline the caption becomes `STALE · RETRYING` and the banner says so.
- Directions (only when a valid route exists): data grid `DISTANCE` `EST. TIME` `ROUTE SOURCE`, and the line `ESTIMATE ONLY — DOES NOT GUARANTEE SAFE TRAVEL`.

---

### COORDINATOR

#### K1 · Verification queue (QUEUE tab)
- **Hero numeral:** pending count in `display-xl`, kicker `AWAITING VERIFICATION`.
- Queue is a list of `list-row`s sorted by submission time. Each row: icon (`users-group-rounded`), title `GROUP OF 4 · COMMUNITY REPORT`, metadata `ZONE 7 · 12 MIN AGO`, right-side `badge-pill` with ID. Row tap opens the verification sheet.
- **Verification sheet** (`bottom-sheet`): request details, coarse location on a mini map, source (SELF / COMMUNITY), duplicate-report suggestions if any, an urgency selector as a contiguous chip strip `LOW | MEDIUM | HIGH | CRITICAL` with icons, and `button-primary` VERIFY plus `button-secondary` CANCEL REQUEST.
- Queue selection and map selection are linked: selecting a row highlights its marker on MAP, and the reverse.

#### K2 · Operational map (MAP tab)
- Layers toggle (chip strip): `SHELTERS | TEAMS | REQUESTS | PLAN`.
- Request markers are coarse (grid-cell center) for privileged views unless a coordinator opens a specific request. No public data is reused here.
- Teams: outlined squares with a `bus` icon.
- Plan overlay: assignment connectors, **solid 2px black = actual route geometry, dashed black = estimate** (see Map rules).

#### K3 · Plan (PLAN tab)
- Top: `button-primary` GENERATE PLAN, with solver runtime shown after completion as `mono-data` (`SOLVED IN 1.8 S · CP-SAT`).
- **Plan summary grid (2×2):** `PEOPLE PLACED` · `UNMATCHED` · `TOTAL TRAVEL` · `PLAN STATUS`.
- **Assignment rows:** each a `list-row` with request → shelter → team, a mono ETA badge, and a left checkbox for selection. Proposed assignments are visually distinct from committed ones: **proposed = dashed hairline border and `PROPOSED` badge; committed = solid border and `RESERVED` badge.** Proposals consume no beds, and the UI must say so: `PROPOSALS DO NOT HOLD BEDS UNTIL APPROVED`.
- **Explanation panel** (collapsible cell per assignment or unmatched item): shows only solver-derived facts such as compatibility, capacity remaining, estimated travel, and reason codes for unmatched requests. No invented counterfactuals.
- `button-primary` APPROVE SELECTED (this is the screen's one red). Small batches only.
- **409 stale plan:** a `notice-banner` `PLAN IS STALE — DATA CHANGED` with `button-secondary` REFRESH and `button-primary` RE-OPTIMIZE replacing the approve button. Approval is never forced.

#### K4 · Shelters (SHELTERS tab)
- Shelter capacity cards (see Shelter card, coordinator variant) with `CAPACITY / OCCUPIED / RESERVED / AVAILABLE` in a 2×2 grid.
- **Closure flow:** `button-secondary` CLOSE SHELTER opens a `bottom-sheet`: `headline-md` "CLOSE [SHELTER]?", `body-md` explaining that new reservations stop and existing commitments will be flagged for human review, a list of affected assignments (count in `display`-scale numeral), and `button-primary` CONFIRM CLOSURE plus `button-text` CANCEL.
- After closure: shelter card shows `CLOSED` inversion; affected assignments appear in a `NEEDS REVIEW` strip at the top of QUEUE and PLAN. No silent rerouting of people already in transit.

#### K5 · Resilience Lab (simulation)
- Entry card in K3 or K4: `SIMULATION · NO REAL DATA AFFECTED`.
- **Persistent `SIMULATION` strip** (28–32px, `surface-muted`, hairlines, mono label `SIMULATION · SEED 4821 · T+00:42`) pinned under the app bar on all Lab screens so it can never be mistaken for live operations.
- Timeline controls as a contiguous control strip: `PLAY | PAUSE | STEP | RESET | BRANCH` with icons plus text. A progress bar shows scenario time.
- Event feed (`list-row`s): `DEMAND SURGE +40`, `SHELTER SH-02 CLOSED`, `TEAM T-03 UNAVAILABLE`, each with a mono timestamp.
- **Comparison table** (greedy vs optimized on identical data), a 3-column hairline grid: metric / GREEDY / OPTIMIZED. Rows: `WEIGHTED UNMATCHED`, `PEOPLE PLACED`, `TRAVEL`, `REASSIGNMENT CHURN`, `RUNTIME`, `HARD VIOLATIONS`. The better value per row is shown in inverted black (not red, not color). Publish real values only.
- Optional analytical layers (see Map rules): coarse demand grid, capacity, allocation flows.

---

### RESPONDER

#### R1 · Tasks
- **Hero block:** group size numeral in `display-xl` with kicker `PICK UP · GROUP OF`.
- Data grid (2×2): `PICKUP` (exact location, visible only to this assigned responder), `DESTINATION` (shelter name), `ETA` (only if routing data supports it, else `ETA UNAVAILABLE`), `STATUS`.
- **Status control:** one full-width `button-primary` showing only the next valid action (`MARK PICKED UP`, then `MARK ADMITTED`). Tapping opens a confirmation `bottom-sheet`; the confirm button disables for ~1s after the first tap to block double-taps. Version conflicts show a refresh notice.
- `button-secondary` NAVIGATE (informational directions) and `button-text` REPORT PROBLEM.
- Empty state: `NO ASSIGNMENTS` with `caption` `LAST SYNCED 14:03`.

#### R2 · Map
- Own route only. Solid line for real geometry, dashed for estimate. Pickup marker red (it is the active location target). Destination shelter black.
- Live location sharing is explicit, foreground-only and stoppable: a `notice-banner` row with a toggle chip `SHARING LOCATION · STOP`. If vehicle movement is simulated, the banner reads `SIMULATED MOVEMENT`.

#### R3 · Me
- Profile, availability toggle, sign out, role chip, app version, build type.

---

## Components (additions)

All additions reuse existing tokens; sketched in React Native terms. HTML equivalents follow the original recipe style.

### notice-banner
A full-bleed strip, `surface-muted`, top and bottom hairlines, icon + `label-uppercase` text, 32px minimum height (grows with wrapped text). Variants differ by **icon and text only**: info (`info-circle`), stale (`refresh`), offline (`wi-fi-router-minimalistic`), error (`danger-triangle`), prototype disclaimer (`shield-warning`).

```html
<div class="bg-[#E5E5E5] border-y border-black min-h-8 px-4 py-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em]">
  <iconify-icon icon="solar:danger-triangle-linear" class="size-4"></iconify-icon>
  <span>[Message]</span>
</div>
```

### shelter-card
```html
<div class="bg-white border border-black">
  <div class="p-4 flex items-start justify-between gap-4">
    <div class="flex-1">
      <h3 class="text-sm font-bold uppercase tracking-tight">[Shelter name]</h3>
      <p class="text-[10px] text-neutral-600 uppercase tracking-wider mt-1">[Address / zone] · UPDATED [time]</p>
    </div>
    <div class="text-[10px] font-mono border border-black px-2 py-1">[3.2 KM]</div>
  </div>
  <div class="grid grid-cols-3 bg-black gap-px border-t border-black">
    <div class="bg-white p-3"><p class="text-[8px] font-bold uppercase tracking-[0.1em]">BEDS OPEN</p><p class="text-sm font-bold font-mono">12/40</p></div>
    <div class="bg-white p-3"><p class="text-[8px] font-bold uppercase tracking-[0.1em]">SUITABLE FOR</p><p class="text-[10px] font-bold uppercase">FAMILY · ACCESS</p></div>
    <div class="bg-white p-3"><p class="text-[8px] font-bold uppercase tracking-[0.1em]">STATUS</p><p class="text-[10px] font-bold uppercase">OPEN</p></div>
  </div>
  <div class="px-4 py-3 border-t border-black"><div class="w-full h-2 bg-[#E5E5E5]"><div class="h-full bg-black" style="width:70%"></div></div></div>
  <p class="px-4 pb-3 text-[10px] text-neutral-600 uppercase tracking-wider">AVAILABLE, NOT RESERVED</p>
</div>
```
Capacity is shown three ways at once (mono fraction, progress bar, text status), so it never depends on color. A **CLOSED** shelter inverts the status cell (black bg, `surface` text), adds `CLOSED` to the title row and hatches the progress bar (see Map rules for the hatch pattern). Coordinator variant adds `RESERVED` and `OCCUPIED` cells and the `CLOSE SHELTER` secondary button.

### status-timeline
A vertical stack of full-bleed cells, one per step. Each cell: left column holds a 40px numbered square, right column holds the step label and timestamp.
- **Completed:** numbered square filled black, text `surface`, label plus mono timestamp.
- **Current:** the whole cell inverted (black bg, `surface` text) with `bold` icon. This is the one inversion on the screen.
- **Upcoming:** normal `surface` cell, muted text (`on-surface-variant`), dashed top border.
- **Skipped** (e.g. PICKED UP for self-travel): `surface-muted` bg with `SKIPPED` label.
Steps are separated by shared hairlines; no connector lines or circles.

```html
<div class="border border-black divide-y divide-black">
  <div class="flex items-stretch bg-black text-[#F5F5F5]">
    <div class="size-14 border-r border-white/30 flex items-center justify-center font-mono text-sm">02</div>
    <div class="flex-1 p-3"><p class="text-[10px] font-bold uppercase tracking-[0.1em]">VERIFIED</p><p class="text-[10px] font-mono">14:02 UTC</p></div>
  </div>
</div>
```

### urgency-badge
Always icon + word, in a `badge-pill` shell with `mono-data`: `▲ LOW`, `▲▲ MEDIUM`, `▲▲▲ HIGH`, `■ CRITICAL` rendered as Solar icons with the word. `HIGH` uses a `bold` icon; `CRITICAL` inverts (black bg, `surface` text). No red.

### bottom-sheet
White (`surface-alt`) cell pinned to the bottom, 1px top border, 0 radius, no shadow, a 40×4px black grabber bar (rectangular). Never covers the tab bar. Confirmation sheets always contain exactly one `button-primary` and one `button-text` CANCEL.

### checkbox / toggle
Square 24px cell with hairline border; checked = black fill with `surface` check icon (`bold`). Toggles are two-cell chip strips (`ON | OFF`) with the active cell inverted. There are no sliding switches.

### stepper (group size)
Three-cell strip: `−` (`button-icon`), mono numeral (`display`-sized `headline-lg`), `+` (`button-icon`). Cells at least 48px.

### stat-cell
Used in data grids: `label-uppercase-sm` caption above a `card-title` or mono value, in a white cell on a black gap-px grid.

## Map rules

- **Basemap:** monochrome/grayscale tiles (a custom grayscale map style for react-native-maps, or a gray MapLibre style) so red and black overlays carry all the meaning. Always show provider attribution.
- **Markers:** all square, no circles except the user's own location dot. Shelter = black square + `home-2`; selected = red square; closed = black square with diagonal hatch and `lock-keyhole`; team = outlined square + `bus`; request (privileged views only) = small outlined square at coarse grid center.
- **Lines:** `solid 2px black` = actual road geometry from the routing service. `dashed 2px black (6/4)` = estimate (haversine, straight line). Never draw a straight line as if it were a road. Legend in a collapsible `caption` strip: `━ ROUTE   ┅ ESTIMATE`.
- **Hatch pattern:** 45° black 1px lines at 6px spacing on `surface-alt`, used for closed/unavailable (shelter bars, unreachable edges, unmatched rows).
- **Heatmap / demand layer:** no gradient and no color ramp. Render as a **coarse square grid** (cell ≥ the privacy minimum, small counts suppressed) filled black at 10% / 25% / 50% / 75% steps with a mono legend. Always labelled `COARSE GRID · SYNTHETIC DATA`. A distance *radius* is drawn with a dashed outline; a travel-time polygon (if ever shown) uses a solid outline and is labelled `TRAVEL TIME`.
- **Performance:** render only necessary markers, cluster beyond zoom thresholds (cluster = black square with mono count), memoize derived GeoJSON, update only changed markers.

## Status & Urgency vocabulary

Request statuses (shown verbatim, uppercase, with icon): `PENDING VERIFICATION · VERIFIED · RESERVED · PICKED UP · ADMITTED · CANCELLED`. Assignment statuses add `NEEDS REVIEW`. Plan statuses: `PROPOSED · PARTIALLY APPROVED · APPROVED · STALE · FAILED`. Present each as a `badge-pill` with `mono-data`; current/active inverts black.

| State | Treatment |
|---|---|
| Normal / active | black text, hairline |
| Current step | black inversion |
| Needs review / stale | `surface-muted` strip + `danger-triangle` or `refresh` icon + words |
| Closed / unavailable | hatch + `CLOSED` word + lock icon |
| Error | `notice-banner` with icon + plain-language message + retry |
| Offline / queued | `notice-banner` `OFFLINE · DRAFT QUEUED, NOT SENT` |

## Offline behaviour (stretch)
- Cached shelters show `CACHED · UPDATED 13:40` in the freshness caption.
- A queued draft request is labelled `QUEUED · NOT SENT · NOT RESERVED` in a persistent banner and in My Status. It is not shown as submitted until the server acknowledges.
- On reconnect: banner `SYNCING…` then resolves to the real status. If precise location was not persisted, prompt to reconfirm before sending.

## Hierarchy & Emphasis
Loudest element is the single red CTA or selected location. Next: the hero numeral, then inverted active state, then bold uppercase titles, then regular body. Maximum one or two red elements on screen at any time.

## Distinctive Details
1. The hairline grid is the design: shared borders, no double lines, no floating cards.
2. Inversion is the only "active" treatment. State changes are instant (`duration-0`).
3. Hero numerals are the masthead: beds open, group size, queue count, step counter.
4. Everything uppercase in chrome tracked +0.1em; display tightened -0.04em.

## Do's and Don'ts

### Do
- Pair every status, urgency and capacity value with an icon and a word.
- Keep the disclaimer visible and the status language truthful.
- Reserve red for one primary action or the selected location per screen.
- Use mono for numbers: beds, distance, ETA, IDs, versions, timestamps, runtimes.
- Show freshness (`UPDATED hh:mm`) on every data-driven screen.
- Disable the primary button until required consent is given.
- Mark proposed vs committed, estimate vs route, simulation vs live with unmistakable text.
- Keep tap targets at least 48px and critical text at 10px or larger.

### Don't
- Don't use red for urgency, errors, closures or warnings.
- Don't add shadows, gradients, rounded corners, circular avatars, pill chips or a third accent color.
- Don't show exact locations on community or public maps, or heatmaps of individuals.
- Don't animate a "dispatch" or "help is coming" effect before a reservation or assignment exists.
- Don't use sliding switches, ease/fade transitions or middle font weights.
- Don't render straight-line estimates as road geometry.
- Don't put real operational data in the simulation or simulation controls near live approval buttons.

## Imagery
WinterLink is data-first, so imagery is minimal. Where imagery appears (onboarding, empty states, shelter thumbnails if licensed), follow the original rules: grayscale by default, square 1px-bordered frames, no shadows. Empty states use a constructivist geometric illustration (black, bone-cream, red anchor dot only) in the style recipe from the base system. Never use photographs of real people in need; synthetic data only.