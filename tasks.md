# TASKS_SCREENS.md — Intro · Welcome · Login · Onboarding · Home · Profile · Settings · Subscription

**Project:** WinterLink (`ShelterGraphWinter/app`) · **Owner:** Vishal (Shresth for auth, AWS and contract items)
**Look and feel:** [`design.md`](./design.md) v3 (Warm Paper Watercolor). Every screen below uses its tokens and components.
**Builds on:** `TASKS_FIXES.md` (crash fixes, guarded buttons, map), `TASKS_V3.md` (Hindi), `TASKS_APK.md` (builds).
**Prefixes:** `NAV-` navigation and boot · `INT-` intro · `WEL-` welcome · `LOG-` login · `ONB-` onboarding · `HOME-` home · `PRO-` profile · `SET-` settings · `SUB-` subscription · `QA-` testing.

> **Do this first:** finish `SAFE-1` (route error boundaries) and `SAFE-2` (guarded buttons) from `TASKS_FIXES.md`. These screens add many new buttons; building them on a base that closes the app on errors would add more crashes.

---

## 0. Overview

### 0.1 The user journey

```
Launch ─► Intro (first time only) ─► Welcome ─► Login ─► Onboarding (first login) ─► Home
                                        │                                              │
                                        └──► Explore as guest ─────────────────────────┤
                                                                                       ▼
                                           Profile ◄── avatar button ── Home ──► Settings
                                              │                                      │
                                              └──────────► Subscription ◄───────────┘
```

### 0.2 Screen inventory

| # | Area | Screens | Roles | Backend dependency | Priority |
|---|---|---|---|---|---|
| 1 | Intro | Brand splash, 3-slide intro | all | none | P1 |
| 2 | Welcome | Welcome, Demo role sheet, Request access | all | none | P0 |
| 3 | Login | Login, Session-expired state, Sign-out | all | Cognito hosted UI, `GET /me` | P0 |
| 4 | Onboarding | Language, How it works, Location, Notifications, Needs, Privacy, Done | all (variants) | none (local) | P0 |
| 5 | Home | Community, Coordinator, Responder home upgrades, Alerts | per role | existing endpoints | P0 |
| 6 | Profile | Overview, Edit, My requests, Saved shelters, Privacy and consent | per role | `GET /me` (more in contract gaps) | P1 |
| 7 | Settings | Settings home, Language, Notifications, Location, Accessibility, Data, About, Legal, Help, Developer | all | none | P0/P1 |
| 8 | Subscription | Plans, Plan detail, Checkout (demo), Result, Manage, Alert subscriptions | all (Organization for coordinators) | none (mock) | P2 |

### 0.3 Order of work

| Step | Track | Why this order | Est. |
|---|---|---|---|
| 1 | **NAV** route groups, boot logic, stores | Everything hangs off this | 4 h |
| 2 | **WEL + LOG** | Needed to reach every other screen | 7 h |
| 3 | **ONB** | First-login flow | 6 h |
| 4 | **HOME** | Role-aware home upgrades | 6 h |
| 5 | **SET** | Settings, language, location, about | 7 h |
| 6 | **PRO** | Profile screens | 6 h |
| 7 | **INT** | Cosmetic, safe to do late | 4 h |
| 8 | **SUB** | Demo-only, last | 8 h |
| 9 | **QA** | Tests, Hindi, device | 5 h |

---

## 1. Decisions to confirm (write them in `docs/adr/ADR-010-account-screens.md`)

| # | Decision | Recommendation |
|---|---|---|
| D1 | What "Subscription" means in a humanitarian app | **Never charge for help.** Subscription screens cover (a) **Alert subscriptions** (free: areas, shelters, severity) and (b) optional **Supporter** and **Organization** plans for extras. Both are **demo only**: no real payment is taken. All shelter discovery, requests, status, directions and the coordinator/responder core loop stay free forever |
| D2 | Accounts | Your Cognito pool is **admin-created only** (`AllowAdminCreateUserOnly`), so there is **no sign-up**. The Welcome screen has **Sign in**, **Explore as guest** and **Need an account?** (an info screen) |
| D3 | Guest mode | Guests can browse shelters (the public `GET /shelters`) and read tips. Asking for help or reporting requires sign-in (the API needs a token). In demo mode (mocks) the role chooser lets you try everything |
| D4 | Login method | Cognito **hosted UI** with Authorization Code + PKCE (the app client doesn't allow in-app password flows). Changing that is a Cognito change that your deploy pipeline blocks on purpose |
| D5 | Where Profile and Settings live | Not in the tab bars (tabs stay as they are). A **profile button in the top app bar** opens Profile; Profile has links to Settings and Subscription |
| D6 | Push notifications | Baseline = **in-app alerts and polling**. Remote push needs a dev build, Firebase credentials and a rebuild: P2 |
| D7 | Where personal data lives | Tokens in **SecureStore**; preferences, favorites, onboarding state, demo subscription in **AsyncStorage**; precise location **never persisted**; sensitive needs (e.g. accessibility, medical) **local only** |
| D8 | Plans and prices | Placeholders: Free, Supporter (₹49/month), Organization (₹499/month). Change freely; clearly labeled "demo" |

---

## 2. Cross-cutting rules for every screen

- [ ] Uses design.md v3 components only (no custom styles outside tokens). Content stays short.
- [ ] All text through `t()` with keys in **English and Hindi** (copy deck in §10). Hindi uses the Devanagari font rules (no italics, no tracking).
- [ ] The **prototype disclaimer** banner stays visible on community-facing screens; location consent stays explicit.
- [ ] Every button uses the guarded handler (`guard()`); each route group has `ErrorBoundary`.
- [ ] Loading, empty, error, offline states designed for each data screen.
- [ ] `testID` and accessibility labels on every control; touch targets ≥ 48 dp.
- [ ] Works in demo mode (`EXPO_PUBLIC_USE_MOCKS=true`) and live mode.
- [ ] No precise location or sensitive details in logs or analytics.

---

## 3. NAV — Navigation, boot logic and stores

### NAV-1 · Route groups · P0 · 1.5 h
```
src/app/
  _layout.tsx                 # providers, fonts, i18n, boot gate
  index.tsx                   # <BootRedirect />
  (intro)/index.tsx
  (auth)/welcome.tsx
  (auth)/login.tsx
  (auth)/request-access.tsx
  (onboarding)/_layout.tsx    # stack with progress dots
  (onboarding)/language.tsx · how-it-works.tsx · location.tsx · notifications.tsx
                              · needs.tsx · privacy.tsx · done.tsx
  (community)/ ...            # existing
  (coordinator)/ ...          # existing
  (responder)/ ...            # existing
  account/profile.tsx · edit.tsx · my-requests.tsx · saved.tsx · privacy.tsx
  settings/index.tsx · language.tsx · notifications.tsx · location.tsx · accessibility.tsx
          · data.tsx · about.tsx · legal.tsx · help.tsx · developer.tsx
  subscription/index.tsx · plan/[id].tsx · checkout.tsx · result.tsx · manage.tsx · alerts.tsx
```
- [ ] Each group has its own `_layout.tsx` exporting the shared `ErrorBoundary`.
- [ ] The existing role/sign-in screen becomes `(auth)/welcome.tsx` (its demo role chips move into the **Demo role sheet**, WEL-3).

### NAV-2 · Persistent stores · P0 · 1.5 h
`src/state/appStore.ts` (zustand + AsyncStorage persist, **non-sensitive only**):
```ts
type AppState = {
  hasSeenIntro: boolean;
  guestMode: boolean;
  onboarding: { complete: boolean; step: string; skipped: string[] };
  prefs: {
    language: 'en' | 'hi';
    largerText: boolean; reduceMotion: boolean; dataSaver: boolean;
    notif: { requestUpdates: boolean; assignmentUpdates: boolean; coldWave: boolean; closures: boolean; quietHours: { on: boolean; from: string; to: string } };
  };
  profile: { displayName?: string; phone?: string; washId?: string; needs: string[]; emergencyContact?: { name: string; phone: string } };
  savedShelterIds: string[];
  subscription: SubscriptionState;   // demo only (SUB track)
  reset(scope: 'session' | 'all'): void;
};
```
- [ ] `session` (tokens, user, role) lives in a separate `authStore` backed by **SecureStore**.
- [ ] `reset('session')` on sign-out clears tokens, query cache, guest flag; keeps language, intro flag, prefs.
- [ ] `reset('all')` = "Clear saved data" in Settings.

### NAV-3 · Boot decision (pure function, unit-tested) · P0 · 1 h
```ts
export function decideInitialRoute(s: {
  ready: boolean; hasSeenIntro: boolean; session: Session | null;
  guestMode: boolean; onboardingComplete: boolean;
}): Href {
  if (!s.ready) return '/splash';
  if (!s.hasSeenIntro) return '/(intro)';
  if (!s.session && !s.guestMode) return '/(auth)/welcome';
  if (!s.onboardingComplete) return '/(onboarding)/language';
  if (s.guestMode) return '/(community)';
  return roleHome(s.session!.role);          // /(community) | /(coordinator) | /(responder)
}
```
- [ ] `BootRedirect` waits for: fonts, i18n, stores hydrated, session restored from SecureStore, then `<Redirect href=... />`. Keep the native splash visible until then (`SplashScreen.preventAutoHideAsync`).
- [ ] Route protection: Expo Router `Stack.Protected` guards (or `Redirect` in layouts): `(community|coordinator|responder)` need a session (or guest for community browsing); onboarding is only reachable if incomplete.
- [ ] A role mismatch (e.g. a community user opening a coordinator URL) redirects to their home with a notice.
- [ ] Unit tests: every branch of `decideInitialRoute`.

### NAV-4 · Entry points to Profile, Settings, Subscription · P0 · 45 min
- [ ] `TopAppBar` gets a **profile avatar button** (watercolor wash, 44 px) on role homes; it opens `/account/profile`.
- [ ] Profile has rows: Edit profile, My requests, Saved shelters, Privacy, **Settings**, **Plans**, Sign out.
- [ ] Android back from a pushed account/settings screen returns to the previous screen; back on a role home exits (with the normal OS behavior).

**NAV done when:** a fresh install lands on Intro, a returning signed-in user lands directly on their home, and a signed-out user lands on Welcome.

---

## 4. INT — Intro (first launch)

### INT-1 · Native splash and brand moment · P1 · 1 h
- [ ] `expo-splash-screen` plugin config: paper background `#F5EFE4`, logo, no long animation. Hide it only after boot is ready (NAV-3). Total splash time under ~1.5 s.
- [ ] Don't show a second fake splash in JS.

### INT-2 · Three-slide intro · P1 · 2.5 h
Paged carousel (`FlatList` with `pagingEnabled`) with pagination dots; each slide = a **watercolor wash** (design.md §10) + a title (`display-md`) + one short sentence (`body-lg`).

| Slide | Title | Sentence |
|---|---|---|
| 1 | Find a warm place nearby | See open shelters and free beds near you. |
| 2 | Ask for help safely | Share your exact location only if you agree. |
| 3 | Stay informed | Get cold-wave alerts and updates. |

- [ ] Controls: `Skip` (text button, top right), `Next` (secondary), last slide `Get started` (primary, the one terracotta button). Language segmented control stays reachable on slide 1.
- [ ] No auto-advance. Swiping works. Dots are tappable. `reduceMotion` = no parallax, fade only.
- [ ] On `Skip` or `Get started` set `hasSeenIntro = true` and go to Welcome.
- [ ] The last slide shows the prototype disclaimer banner.
- [ ] Settings → About → **Replay intro** (INT-3).
- [ ] Accessibility: each slide announced as "Slide 1 of 3, title, sentence".

### INT-3 · Replay hook · P2 · 15 min
- [ ] Route `/(intro)` also reachable from About with a `?replay=1` param that doesn't reset onboarding.

**INT done when:** first launch shows the three slides once; later launches skip them; the screens look right in Hindi.

---

## 5. WEL — Welcome

### WEL-1 · Welcome screen · P0 · 2.5 h
Layout (design.md v3, comfortable density):
- Top: language segmented control `EN | हिं` (right), no back button.
- Hero: large circular watercolor wash with `shadows.ring`, wordmark title, tagline: **Connecting communities. Combating the cold.**
- Disclaimer `notice-banner` (lavender) with the existing prototype text.
- Buttons stacked: **Sign in** (`button-primary`, the one terracotta button), **Explore as guest** (`button-secondary`), **Need an account?** (`button-text`).
- Demo mode only: a fourth entry **Try the demo** (`button-secondary` with `flask` icon) opening the role sheet (WEL-3). Hidden in live builds unless the dev flag is on.
- Footer: tiny `caption` with app version.
- [ ] States: loading (while session restores) shows the wash and skeleton buttons; offline shows a banner but Sign in still works once back online.

### WEL-2 · Explore as guest · P0 · 1 h
- [ ] Sets `guestMode = true`, goes through the short onboarding (language, location explainer) and lands on **Community → Shelters**.
- [ ] Guest restrictions shown in a tasteful banner: "Sign in to ask for help." Tapping **Request** or **Report** opens a sheet: explanation + **Sign in** + **Not now**. No crash, no dead end.
- [ ] Guests only call public endpoints (`GET /shelters`).

### WEL-3 · Demo role sheet (demo mode) · P0 · 1.5 h
Replaces the current role chip + "Open workspace" screen without removing its function.
- [ ] `bottom-sheet` with segmented role chips (Community, Coordinator, Responder), a short sentence for the chosen role, and **Open** (`button-primary`).
- [ ] Creates a fake session `{ role, demo: true }`, marks it clearly (a "Demo" pill in the app bar), then continues to onboarding/home.
- [ ] Keep Mode and Active role info under a small "Details" disclosure.

### WEL-4 · Request access screen · P1 · 1 h
- [ ] Explains: **Accounts are created by your organization. Ask your coordinator to add you.** Shows a contact placeholder (team email) and a `Back to sign in` button.
- [ ] No form, because the pool is admin-only.

**WEL done when:** all three entries (Sign in, Guest, Demo) lead somewhere valid and Hindi text is complete.

---

## 6. LOG — Login

### LOG-1 · Login screen · P0 · 2 h
- [ ] Screen contents: title **Sign in securely**, one sentence "You'll go to a secure page to sign in.", mode badge (**Live** or **Demo data**), **Continue** (`button-primary`), **Forgot password?** (`button-text`, opens the hosted UI's reset page), **Back**.
- [ ] States: idle, opening browser (button shows **Working…**, disabled), cancelled (notice "Sign-in was cancelled."), failed (notice with retry, never a crash), offline (banner).
- [ ] In demo mode, **Continue** shows the demo role sheet instead of opening a browser.

### LOG-2 · Cognito sign-in with PKCE · P0 · 3 h (with Shresth)
```ts
// src/features/auth/useSignIn.ts (skeleton)
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
WebBrowser.maybeCompleteAuthSession();

const redirectUri = AuthSession.makeRedirectUri({ scheme: 'sheltergraph', path: 'auth/callback' });
const discovery = {
  authorizationEndpoint: `https://${COGNITO_DOMAIN}/oauth2/authorize`,
  tokenEndpoint:         `https://${COGNITO_DOMAIN}/oauth2/token`,
  revocationEndpoint:    `https://${COGNITO_DOMAIN}/oauth2/revoke`,
};

const [request, , promptAsync] = AuthSession.useAuthRequest(
  { clientId: COGNITO_CLIENT_ID, redirectUri, scopes: ['openid', 'winterlink/api'], usePKCE: true },
  discovery,
);
// on success: AuthSession.exchangeCodeAsync({ clientId, code, redirectUri, extraParams: { code_verifier: request!.codeVerifier! } }, discovery)
```
- [ ] The redirect URI printed in a dev build must equal exactly `sheltergraph://auth/callback`.
- [ ] Store access + refresh tokens in **SecureStore**; keep the access token in memory for requests.
- [ ] Refresh with `AuthSession.refreshAsync` shortly before expiry; one refresh at a time (lock).
- [ ] After login call `GET /me`; use the returned **role and workspace** to pick the home (don't trust the token alone).
- [ ] Works only in a dev build or APK (Expo Go can't use the custom scheme).

### LOG-3 · Session handling · P0 · 1.5 h
- [ ] `401` anywhere → try one refresh → else sign out and go to Login with a banner **Session expired. Sign in again.**
- [ ] `403` → role-mismatch screen (existing `ErrorState`), not a crash.
- [ ] Session restored at boot from SecureStore (NAV-3).
- [ ] **Sign out:** confirmation sheet → revoke token → open the hosted UI logout (`sheltergraph://auth/logout`) → `reset('session')` → Welcome.
- [ ] Never log tokens (redact helper).

### LOG-4 · Error cases checklist · P1 · 45 min
| Case | Expected |
|---|---|
| `redirect_mismatch` | Clear dev message in the log, user sees "Couldn't sign in. Try again." |
| User closes the browser tab | "Sign-in was cancelled." |
| No network | Offline banner, Continue disabled with reason |
| Wrong role for the screen opened | Redirect home with a notice |
| Token refresh fails | Back to Login with the expired-session banner |

**LOG done when:** all three demo accounts (community, coordinator, responder) sign in on the APK, land on the right home, survive an app restart, and sign out cleanly.

---

## 7. ONB — Onboarding (first sign-in)

Persist `onboarding.step` after each screen so quitting mid-way resumes. Dots show progress; **Back** and **Skip** are available everywhere except the privacy step. Keep each screen to one idea and little text.

### ONB-1 · Shell and progress · P0 · 1.5 h
- [ ] `(onboarding)/_layout.tsx` with a shared header (progress dots, Skip text button), safe-area padding, floating bottom button area.
- [ ] Variants by role/session: **Community** all steps; **Coordinator/Responder** skip Needs; **Guest** only Language and Location.
- [ ] Each step = `Card` over `PaperBackground`, one `button-primary`, optional text secondary.

### ONB-2 · Language · P0 · 45 min
- [ ] Two large tiles **English** and **हिंदी** (with a check on the selected one); switching applies instantly. Skipped if the user already chose a language on Welcome.

### ONB-3 · How it works (per role) · P1 · 1 h
Three icon + one-line cards, then **Next**:
| Role | Cards |
|---|---|
| Community | Find shelters · Ask for help · Track your request |
| Coordinator | Review requests · Plan placements · Approve and track |
| Responder | See your jobs · Update progress · Stay safe |

### ONB-4 · Location pre-permission · P0 · 1.5 h
- [ ] Title **Allow location?**; sentence "Used only while the app is open, to find nearby shelters."; **Allow** triggers the OS prompt (foreground only); **Not now** continues (manual pin always works).
- [ ] Shows the result (granted / denied / blocked → "Open settings" link) without blocking.
- [ ] Does **not** ask for background location, and does **not** store coordinates.
- [ ] Uses the safe location helper from `TASKS_FIXES.md` (FX-2), no raw calls.

### ONB-5 · Notifications · P1 · 1 h
- [ ] Title **Get updates?**; toggles for Request updates, Cold-wave alerts, Shelter closures (responder: Assignment updates). Saves to `prefs.notif`.
- [ ] Baseline: preferences drive **in-app** alerts. If push is enabled later (SET-3, P2) this step also requests the OS permission. Skippable.

### ONB-6 · Needs (optional, community only) · P1 · 1 h
- [ ] Multi-select tiles: Family or children, Wheelchair, Medical attention, Pet. **Saved on this phone only**, used to pre-fill the request form, never sent unless the user submits a request.
- [ ] Optional emergency contact (name, phone) stored locally; skip always allowed.

### ONB-7 · Privacy summary · P0 · 1 h
- [ ] Three short lines: this is a prototype with sample data; your exact location is shared only when you agree; you can delete saved data in Settings. A **Learn more** link opens the Privacy screen.
- [ ] Checkbox **I understand** required to continue (the one required step).

### ONB-8 · Done · P0 · 45 min
- [ ] Wash illustration + **All set** + `Continue` to the role home. Sets `onboarding.complete = true`.
- [ ] One-time welcome toast on the home screen: **Welcome, {{name}}**.

**ONB done when:** a new user completes onboarding in under 60 seconds, quitting mid-way resumes at the right step, and every step is skippable except Privacy.

---

## 8. HOME — Home screens (role-aware)

Existing elements and buttons stay. These tasks **add modules** and polish states.

### HOME-1 · Shared home header · P0 · 1.5 h
- [ ] Greeting line (time-of-day + name, e.g. "Good morning, Anita"), kicker date, avatar button (Profile), language control. Name falls back to the email prefix or "friend" (translated).
- [ ] `Demo` pill when in demo mode; `Guest` pill when a guest.

### HOME-2 · Community home · P0 · 3 h
Order of modules (top to bottom):
1. Disclaimer banner (existing).
2. **Hero** `card-soft` with beds-open number (existing) and freshness.
3. The two actions: **Request assistance** and **Report someone** (existing buttons).
4. **Current request card** (existing) → My Status.
5. **Alerts strip** (new, HOME-5): the latest alert, tap to open the feed.
6. Filters, map/list toggle, **nearby shelters** list (existing).
7. **Safety tips** card (new, static, collapsible): 3 cold-wave tips (layers, check on neighbors, warm drinks).
- [ ] Pull-to-refresh and an explicit refresh; guests see the same without the request card, with a "Sign in to ask for help" banner.
- [ ] All data states designed (loading, empty, error, stale, offline).

### HOME-3 · Coordinator home overview · P1 · 2 h
On top of the existing Queue tab add an **Overview card** (not a new tab): counts for Pending, Unmatched, Needs review (tap to filter), open shelters with beds left, teams available. Compact density, same buttons.

### HOME-4 · Responder home · P1 · 1.5 h
- [ ] Next-job card stays the hero; add a small **Today** summary (completed, remaining) and the location-sharing row (existing behavior).

### HOME-5 · Alerts feed (in-app) · P1 · 2.5 h
- [ ] Data: mock alerts (cold-wave warning, shelter closed, shelter capacity update) with severity (Info, Warning, Critical) shown as **icon + word + tint**. In live mode derive "shelter closed/low beds" alerts from shelter data; official weather alerts are out of scope.
- [ ] Alerts screen: grouped Today and Earlier, mark as read, empty state ("No alerts right now").
- [ ] Respects alert preferences (ONB-5/SET-3) and subscribed areas (SUB-7).
- [ ] Unread badge on the strip (count + text, not color alone).

### HOME-6 · Home QA · P0 · 1 h
- [ ] Each role's home loads from cold start, after login and after onboarding, in English and Hindi, with no crash on any button.

---

## 9. PRO — User profile screens

Entry: avatar button → `/account/profile`.

### PRO-1 · Profile overview · P1 · 2 h
- [ ] Hero: large watercolor wash avatar (choose from 6 washes, chosen by hash or the user), display name (`display-md`), email (from the token), role pill, workspace name, "Member since" (if provided).
- [ ] Role-specific card: **Responder** shows team and seats (read-only), **Coordinator** shows workspace and shelters managed (read-only), **Community** shows language and saved shelters count.
- [ ] Rows (list rows with chevrons): Edit profile, My requests (community), Saved shelters, Privacy and consent, Settings, Plans, **Sign out**.
- [ ] Demo and guest variants: Guest shows a **Sign in** card instead of the details.

### PRO-2 · Edit profile · P1 · 2 h
- [ ] Fields: Display name, Phone (optional), Avatar wash picker. Needs and emergency contact (optional, same as ONB-6).
- [ ] Validation with `zod` (name length, phone format), inline errors with icon + text.
- [ ] Save button (`button-primary`), unsaved-changes confirmation on back.
- [ ] **Storage:** local only (AsyncStorage). A server-side profile needs contract support (see §11); the screen is written against a `profileRepo` interface so swapping later is trivial.
- [ ] Banner: **Saved on this phone only.**

### PRO-3 · My requests (community) · P1 · 2 h
- [ ] List of your requests with status pills and dates. Tap → My Status.
- [ ] Data: today the app stores only the current `requestId`. Keep a **local history of request IDs** and fetch each with `GET /requests/{id}`; or use a list endpoint if added (see §11).
- [ ] Empty state: **No requests yet**.

### PRO-4 · Saved shelters · P2 · 1.5 h
- [ ] Heart toggle on shelter cards/details writes `savedShelterIds`; this screen lists them using fresh public shelter data (status pill, beds, distance). Missing shelters show "No longer listed".

### PRO-5 · Privacy and consent · P1 · 2 h
- [ ] Plain-language list: what is stored on this phone, what is sent to the server, and when.
- [ ] **Consent history** (local): each time you agreed to share an exact location (time, request ID).
- [ ] Actions: **Clear saved data** (local) and **Request account deletion** (explains the organization removes accounts; shows a contact; no fake delete).
- [ ] Never shows precise coordinates.

### PRO-6 · Sign out · P0 · covered by LOG-3

**PRO done when:** profile opens from every home, edits persist after restart, the guest/demo variants show correct content, and no screen reveals precise location.

---

## 10. SET — Settings

Entry: Profile → Settings (and a gear on the Profile app bar). A grouped list of rows with icons.

### SET-1 · Settings home · P0 · 1.5 h
Groups and rows (each opens its own screen unless noted):

| Group | Rows |
|---|---|
| General | Language · Notifications · Location · Accessibility |
| Data | Data and storage |
| Support | Help · About · Legal |
| Account | Plans (→ Subscription) · Sign out |
| (hidden) | Developer (appears after tapping the version 7 times) |

### SET-2 · Language · P0 · 1 h
- [ ] **English** and **हिंदी** tiles with live preview text; the same toggle as in the top bar stays working; persists.

### SET-3 · Notifications · P1 · 2 h
- [ ] Toggles per category (Request updates, Assignment updates (responder), Cold-wave alerts, Shelter closures) and **Quiet hours** (from/to time).
- [ ] Shows the **OS permission state** with an **Open system settings** button (`Linking.openSettings()`).
- [ ] P2: remote push with `expo-notifications` (plugin, Firebase `google-services.json` via EAS, rebuild, token registration needs a backend endpoint). Until then these toggles control in-app alerts only, stated plainly in a hint.

### SET-4 · Location · P0 · 1.5 h
- [ ] Shows permission status (Allowed while using / Denied / Blocked / Services off), **Open system settings**, and a note: "Used only while the app is open."
- [ ] **Clear saved pin** (removes any remembered manual pin from the device).

### SET-5 · Accessibility and display · P1 · 2 h
- [ ] **Larger text** toggle (multiplies the text scale up to the allowed limit on top of system font scale; hero numerals capped).
- [ ] **Reduce motion** (also follows the OS setting).
- [ ] **Data saver / Low effects** (maps to `LOW_FX`: no blur, gradients, simple shadows) for cheap phones.
- [ ] Live preview card at the top shows the effect.

### SET-6 · Data and storage · P1 · 1.5 h
- [ ] Cache size (shelter cache, map style), **Clear cache**, **Clear saved data** (confirmation sheet; `reset('all')`, keeps nothing but language).
- [ ] Offline shelter cache status ("Updated 13:40").

### SET-7 · About · P0 · 1.5 h
- [ ] App name, version (`expo-application`), build number, runtime/update id (if EAS Update), environment (Live/Demo), API region.
- [ ] **Replay intro**, **Credits and licenses** (OpenStreetMap contributors, OpenFreeMap, MapLibre, Phosphor Icons, Fraunces, Inter, Noto fonts), prototype disclaimer text.
- [ ] Tapping the version 7 times unlocks Developer options (toast "Developer options on").

### SET-8 · Legal · P1 · 1 h
- [ ] Privacy summary and Terms as static screens (placeholder text clearly marked "prototype"), data-attribution notice, and "AI-tool disclosure" line the hackathon asks for.

### SET-9 · Help · P1 · 1.5 h
- [ ] Short FAQ (accordion): How do I ask for help? Is my location shared? Why is my request "waiting"? What does "reserved" mean?
- [ ] Emergency advice card: **In a real emergency call your local emergency services.** (no hard-coded number that might be wrong for the user's country; if you add the India number, label it clearly).
- [ ] Contact: team email placeholder.

### SET-10 · Developer options (hidden) · P1 · 1 h
- [ ] The existing dev panel and design gallery move here: mock/live switch (dev builds only), scenario switcher (409, timeout, offline, GPS denied), recent errors with Copy, reset demo data, role switcher.
- [ ] Not reachable in the live release build unless unlocked with the 7-tap gesture and `EXPO_PUBLIC_ENABLE_DEV_PANEL=true`.

**SET done when:** every row opens a working screen, language and display toggles persist after restart, permission links open the OS settings, and Clear saved data really clears state without breaking the app.

---

## 11. Contract gaps to raise with Shresth (before building PRO and SUB for real)

The API doesn't offer these today. Each has a fallback so nothing blocks you.

| Gap | Used by | Fallback |
|---|---|---|
| `PATCH /me` (display name, phone, language) | PRO-2 | Local-only profile (AsyncStorage) |
| `GET /requests/mine` (list my requests) | PRO-3, HOME-2 | Local list of request IDs + `GET /requests/{id}` |
| Delete-my-data / account deletion request | PRO-5 | Informational screen only |
| `GET/POST /alerts` and alert-subscription endpoints | HOME-5, SUB-7 | Mock alerts + local preferences |
| `GET /subscriptions/me`, `POST /subscriptions`, `DELETE /subscriptions/{id}` | SUB track | Demo-only local subscription |
| Push token registration endpoint | SET-3 (P2) | In-app alerts only |
| Cognito: self-sign-up or password flow | WEL/LOG | Admin-created accounts + hosted UI |

Any new DynamoDB tables or Cognito changes are blocked by your deploy pipeline by design; Shresth runs those change sets manually.

---

## 12. SUB — Subscription screens (demo only)

> **Principles:** (1) No safety feature is ever paywalled. (2) No real payment, no card numbers, no billing code in this prototype: the screens use a **"Pay (demo)"** button. (3) Every screen says "Demo" clearly. (4) Behind a flag: `EXPO_PUBLIC_ENABLE_SUBSCRIPTIONS`.

### SUB-0 · Plans and entitlements · P2 · 1.5 h
| Plan | Price (demo) | Who | Includes |
|---|---|---|---|
| **Free** | ₹0 | Everyone | **All help features**: shelters, requests, reports, status, directions, responder tasks, coordinator core loop. 1 alert area, in-app alerts |
| **Supporter** | ₹49 / month | Community | Up to 5 alert areas, quiet hours, supporter badge on profile, early access to new features |
| **Organization** | ₹499 / month | Coordinators | Extra team seats, CSV report export, multi-shelter overview, priority support |
- [ ] `src/features/subscription/plans.ts` holds plans, features (icon + word), prices, and **`FREE_FOREVER` list**. A unit test fails if any `FREE_FOREVER` feature is ever referenced by `requiresEntitlement(...)`.
- [ ] `useEntitlement('alertAreas')` returns `{ allowed, limit }` from the current plan. Only extras use it.

### SUB-1 · Local subscription model · P2 · 2 h
```ts
type SubscriptionState = {
  planId: 'free' | 'supporter' | 'organization';
  status: 'none' | 'trial' | 'active' | 'canceled' | 'expired' | 'payment_failed';
  billing: 'monthly' | 'yearly';
  startedAt?: string; renewsAt?: string; endsAt?: string;
};
```
- [ ] Persisted in `appStore`. Transitions are pure functions (`subscribe`, `cancel`, `reactivate`, `changePlan`), unit-tested.
- [ ] Cancel keeps benefits until `endsAt` (shown plainly).
- [ ] Dev panel can force `payment_failed` or `expired`.

### SUB-2 · Plans screen · P2 · 2.5 h
- [ ] Entry from Profile and Settings. Top **banner**: **All help features are always free.**
- [ ] `Monthly | Yearly` segmented control (yearly shows a "2 months free" pill).
- [ ] Plan cards (Free, Supporter, Organization; Organization visible to coordinators, collapsed for others): name, price, 3–4 feature rows with icons, **Choose plan** (`button-primary` on the highlighted plan only, `button-secondary` on others), current plan labeled **Current plan** (pill + word).
- [ ] Hindi plan names: मुफ़्त, सहयोगी, संगठन.

### SUB-3 · Plan detail and compare · P2 · 1.5 h
- [ ] Tap a card → details: full feature list, "Good for", FAQ (cancel anytime, no real charge in the demo).
- [ ] **Compare** card: a table with rows (alert areas, quiet hours, extra seats, export) and ✓ icon + word per plan (never color-only).

### SUB-4 · Checkout (demo) · P2 · 2 h
- [ ] Summary card (plan, billing period, price, renewal date).
- [ ] A clear `notice-banner`: **Demo payment. No real charge.**
- [ ] Terms checkbox, then **Pay (demo)** (disabled until checked, double-tap guarded, idempotency key kept for retries).
- [ ] **No card fields.** Pay (demo) simulates 1.2 s processing ("Working…").
- [ ] The dev panel can force failure or a pending result.

### SUB-5 · Result screens · P2 · 1 h
| Result | Content |
|---|---|
| Success | Wash + "You're on {{plan}}" + next renewal date + **Done** |
| Failed | "Payment didn't go through" + **Try again** + **Back** (the plan doesn't change) |
| Pending | "We're confirming" + **Refresh** (never claim success before it is confirmed) |

### SUB-6 · Manage subscription · P2 · 2 h
- [ ] Current plan card (status pill, next renewal or end date, billing period).
- [ ] Actions: **Change plan**, **Cancel plan** (confirmation sheet with plain consequences and the end date; `button-text` cancel), **Restore** (demo: re-reads the local state), **Billing history** (list of demo receipts).
- [ ] Past-due/expired states show a banner with **Update** or **Choose plan**.

### SUB-7 · Alert subscriptions (free) · P2 · 2.5 h
- [ ] Screen: **Alert areas** list with add/remove (area name + radius from a few preset synthetic zones or the map pin), per-area severity (Info/Warning/Critical), delivery (in-app now; push later).
- [ ] The Free plan allows 1 area; adding more shows the Supporter benefit with a calm upgrade prompt, never blocking viewing of alerts.
- [ ] Feeds `HOME-5` (alerts strip and feed filter).

### SUB-8 · Gating and safety tests · P2 · 1 h
- [ ] Unit tests: free plan can request help, view shelters, use directions, coordinator can verify/plan/approve/close shelters.
- [ ] A Maestro flow proves a free account completes the full request loop.

### SUB-9 · Real billing (out of scope unless you decide to do it) · P3
Google Play Billing via `react-native-iap` or RevenueCat needs: a Play Console account, products, license testers, backend receipt validation, a rebuild, and store policy review. **Not recommended for the hackathon.**

**SUB done when:** a user can browse plans, "subscribe" in demo mode, see the plan reflected on Profile, change/cancel it, add alert areas within limits, and a free user can still complete every help flow.

---

## 13. Copy deck (EN / HI drafts, **have a fluent speaker review**)

Keep keys in the locale files with the prefixes `btn.`, `label.`, `title.`, `msg.`, `hint.`.

| Screen | English | Hindi (draft) |
|---|---|---|
| Intro 1 | Find a warm place nearby | पास में गर्म आश्रय खोजें |
| Intro 1 | See open shelters and free beds near you. | अपने पास खुले आश्रय और खाली बिस्तर देखें। |
| Intro 2 | Ask for help safely | सुरक्षित तरीके से मदद माँगें |
| Intro 2 | Share your exact location only if you agree. | अपनी सटीक लोकेशन तभी साझा करें जब आप सहमत हों। |
| Intro 3 | Stay informed | जानकारी पाते रहें |
| Intro 3 | Get cold-wave alerts and updates. | शीत लहर की चेतावनी और अपडेट पाएँ। |
| Intro | Next / Skip / Get started | आगे / छोड़ें / शुरू करें |
| Welcome | Connecting communities. Combating the cold. | समुदायों को जोड़ें। ठंड से लड़ें। |
| Welcome | Sign in | साइन इन करें |
| Welcome | Explore as guest | अतिथि के रूप में देखें |
| Welcome | Try the demo | डेमो आज़माएँ |
| Welcome | Need an account? | खाता चाहिए? |
| Request access | Accounts are created by your organization. | खाते आपके संगठन द्वारा बनाए जाते हैं। |
| Request access | Ask your coordinator to add you. | अपने समन्वयक से जोड़ने को कहें। |
| Login | Sign in securely | सुरक्षित रूप से साइन इन करें |
| Login | You'll go to a secure page to sign in. | साइन इन के लिए आप एक सुरक्षित पेज पर जाएँगे। |
| Login | Continue | जारी रखें |
| Login | Forgot password? | पासवर्ड भूल गए? |
| Login | Sign-in was cancelled. | साइन इन रद्द किया गया। |
| Login | Couldn't sign in. Try again. | साइन इन नहीं हो सका। फिर कोशिश करें। |
| Login | Session expired. Sign in again. | सत्र समाप्त हो गया। फिर से साइन इन करें। |
| Onboarding | Allow location? | लोकेशन की अनुमति दें? |
| Onboarding | Used only while the app is open, to find nearby shelters. | सिर्फ़ ऐप खुला होने पर, पास के आश्रय खोजने के लिए। |
| Onboarding | Allow / Not now | अनुमति दें / अभी नहीं |
| Onboarding | Get updates? | अपडेट चाहिए? |
| Onboarding | Special needs (optional) | विशेष ज़रूरतें (वैकल्पिक) |
| Onboarding | Saved on this phone only. | सिर्फ़ इस फ़ोन में सहेजा गया। |
| Onboarding | I understand | मैं समझ गया/गई |
| Onboarding | All set | सब तैयार है |
| Home | Welcome, {{name}} | स्वागत है, {{name}} |
| Home | Good morning, {{name}} | सुप्रभात, {{name}} |
| Home | Alerts / Safety tips | चेतावनियाँ / सुरक्षा सुझाव |
| Home | No alerts right now | अभी कोई चेतावनी नहीं |
| Guest | Sign in to ask for help. | मदद माँगने के लिए साइन इन करें। |
| Profile | Profile / Edit profile | प्रोफ़ाइल / प्रोफ़ाइल बदलें |
| Profile | My requests / Saved shelters | मेरे अनुरोध / सहेजे गए आश्रय |
| Profile | Privacy and consent | गोपनीयता और सहमति |
| Profile | Display name / Save | दिखने वाला नाम / सहेजें |
| Profile | Sign out | साइन आउट |
| Settings | Settings / Language | सेटिंग्स / भाषा |
| Settings | Notifications / Location | सूचनाएँ / लोकेशन |
| Settings | Accessibility / Data and storage | सुगम्यता / डेटा और स्टोरेज |
| Settings | About / Help / Legal | ऐप के बारे में / सहायता / कानूनी |
| Settings | Open system settings | सिस्टम सेटिंग्स खोलें |
| Settings | Larger text / Reduce motion | बड़ा टेक्स्ट / कम गति |
| Settings | Data saver | डेटा सेवर |
| Settings | Clear saved data | सहेजा डेटा हटाएँ |
| Help | In a real emergency call your local emergency services. | असली आपात स्थिति में अपनी स्थानीय आपातकालीन सेवाओं को कॉल करें। |
| Subscription | Plans / Free / Supporter / Organization | प्लान / मुफ़्त / सहयोगी / संगठन |
| Subscription | Monthly / Yearly | मासिक / वार्षिक |
| Subscription | All help features are always free. | मदद की सभी सुविधाएँ हमेशा मुफ़्त हैं। |
| Subscription | Choose plan | प्लान चुनें |
| Subscription | Demo payment. No real charge. | डेमो भुगतान। कोई असली शुल्क नहीं। |
| Subscription | Pay (demo) | भुगतान करें (डेमो) |
| Subscription | Manage plan / Cancel plan | प्लान प्रबंधित करें / प्लान रद्द करें |
| Subscription | Renews on {{date}} | {{date}} को नवीनीकरण |
| Subscription | Alert areas | चेतावनी क्षेत्र |

- [ ] Run `make i18n-check` (from `TASKS_V3.md` HI-5): keys equal in both languages, no untranslated Hindi values.
- [ ] Safety-critical lines (disclaimer, location consent, "Demo payment. No real charge.", emergency advice) must be reviewed by a fluent speaker.

---

## 14. QA — Tests and acceptance

### QA-1 · Unit and component tests · P0 · 2 h
- [ ] `decideInitialRoute` (all branches), subscription transitions, entitlement rules (FREE_FOREVER), `reset` scopes, profile `zod` schemas.
- [ ] Component tests: Welcome buttons route correctly, Login states, Onboarding resume, Settings toggles persist, Plans screen renders for each role.

### QA-2 · Maestro flows · P1 · 2 h
| Flow | Covers |
|---|---|
| `20-first-run.yaml` | Intro → Welcome → Demo role → Onboarding (skip optional steps) → Home |
| `21-guest.yaml` | Explore as guest → shelters → tap Request → sign-in sheet |
| `22-login-live.yaml` | Real Cognito sign-in with a demo account (APK, live build) |
| `23-settings.yaml` | Language switch, Larger text, Clear saved data |
| `24-profile.yaml` | Edit name, persists after restart |
| `25-subscription.yaml` | Plans → Supporter → Pay (demo) → Manage → Cancel |
| `26-free-loop.yaml` | A free user completes request → status (proves no paywall on help) |

### QA-3 · Manual matrix on the APK (English and Hindi) · P0 · 1 h
- [ ] Fresh install: Intro shown once; second launch skips it.
- [ ] Each of the three roles: login, onboarding, home, profile, settings, sign out, relaunch.
- [ ] Airplane mode on each screen (no crash, correct banner).
- [ ] Font scale 1.3 and 320 dp width: no clipped Hindi text.
- [ ] Android back on every screen behaves sensibly.
- [ ] No button closes the app.

### QA-4 · Privacy check · P0 · 30 min
- [ ] Logs contain no tokens, coordinates or needs.
- [ ] SecureStore holds only tokens; AsyncStorage holds no precise location or health data beyond the local "needs" the user chose to save.
- [ ] Clear saved data and Sign out remove everything intended.

---

## 15. Dependencies, risks and cut order

| Dependency / risk | Mitigation |
|---|---|
| Cognito client ID and domain (Shresth) | Needed for LOG-2; demo mode works without it |
| Admin-only accounts | Welcome clearly explains it; demo and guest paths keep the app usable |
| New native modules (notifications, if used) | Only P2; a rebuild of the APK is required |
| Many new screens → many new crash surfaces | SAFE-1/2 first; QA-3 matrix; Maestro flows |
| Hindi copy quality | Review before the demo |
| Time | Cut order below |

**Cut order if behind:** SUB-9, SUB-6/7 details → SUB-3 compare → PRO-4 saved shelters → SET-9 FAQ depth → INT-2 animations → HOME-3 overview.
**Never cut:** NAV-3 boot logic, WEL-1/2/3, LOG-2/3, ONB-4 and ONB-7 (location and privacy), HOME-2, SET-2/4/7, the "help is always free" rule, QA-3.

## 16. Final checklist
- [ ] Boot routing works for new, returning, guest and signed-out users.
- [ ] Welcome, Login (live and demo), Onboarding, Home (3 roles), Profile, Settings and Subscription screens all exist and open from the right entry points.
- [ ] Every string exists in English and Hindi; `make i18n-check` passes.
- [ ] design.md v3 followed (one terracotta primary button per screen, icon + word for statuses).
- [ ] No help feature is gated; subscription screens clearly say "Demo".
- [ ] All buttons guarded; route error boundaries in place; Maestro flows and manual matrix pass.
- [ ] New APK built (if native modules were added), release notes updated.