# TASKS_APK.md — Turn WinterLink into an installable Android APK

**Project:** WinterLink (`ShelterGraphWinter/app`) · **Owner:** Vishal (with Shresth for AWS/Cognito items)
**Result you want:** a file `WinterLink-v1.0.0-*.apk` that anyone can install on an Android phone, plus a GitHub Release, install instructions, and (optionally) a web link.
**Builds on:** `TASK.md` (A1 dev build), `TASKS_V3.md` (map renderers, Hindi), your backend docs (`docs/cicd.md`, `docs/deployment-sydney.md`).

---

## 0. The big picture

```
Your code (app/)  ──►  EAS Build (Expo cloud)  ──►  APK file  ──►  phone / GitHub Release
        ▲                      ▲
 app.config.ts           eas.json + env vars
 (name, package,         (build profiles, API URL,
  icon, plugins)          Cognito IDs, map key)
```

### 0.1 What you will produce

| Artifact | Purpose | Backend | Login |
|---|---|---|---|
| `WinterLink-v1.0.0-demo.apk` | Safe demo: works anywhere, no accounts | Mock data | None |
| `WinterLink-v1.0.0-live.apk` | Real demo against your AWS stack | Live (Sydney API) | Cognito (demo users) |
| GitHub Release page | Download link + checksum + install steps | | |
| (optional) Web build | Link judges can open in a browser | Mock | None |

### 0.2 Order of work and time

| Step | Track | Time (your effort) | Waiting |
|---|---|---|---|
| 1 | APK-A accounts + tools | 30 min | |
| 2 | APK-B pre-flight audit | 1–1.5 h | |
| 3 | APK-C app config | 45 min | |
| 4 | APK-D EAS config + env vars | 45 min | |
| 5 | APK-E Google Maps key + SHA-1 | 45 min | |
| 6 | APK-F Cognito sign-in check | 45 min | |
| 7 | APK-G first build + install + smoke test | 1 h | 15–40 min (build queue) |
| 8 | APK-H release package | 45 min | |
| 9 | APK-I CI automation (optional) | 1 h | |
| – | APK-J local build fallback, APK-K troubleshooting | as needed | |

**Tip:** do a **demo-profile build first** (mocks, no login, no maps key needed to boot). It proves the pipeline works. Add live login and the Google Maps key after that.

---

## 1. Decisions to make first (write them in `docs/adr/ADR-007-apk-distribution.md`)

| # | Decision | Recommendation |
|---|---|---|
| D1 | Android package name | `com.crunchhack.winterlink` (lowercase, no spaces). **Pick once.** Changing it later changes the app identity and breaks the Google Maps key restriction |
| D2 | Expo account that owns the build | One shared Expo **organization** (free) so Shresth can also build; otherwise Vishal's personal account |
| D3 | Build types | Two preview profiles: `preview-demo` (mocks) and `preview-live` (AWS) |
| D4 | Dev panel in final APK | Visible in demo APK (useful for scenarios), **hidden** in live APK |
| D5 | Signing | Let EAS generate and store the keystore, then **download a backup** (APK-E4) |
| D6 | Store release | Not needed for the hackathon. APK + GitHub Release is enough |
| D7 | Version | `1.0.0` for the submission; bump for every shared build |

---

## 2. Tracks and tasks

### APK-A · Accounts and tools

#### A1 · Expo account and EAS CLI · P0 · 20 min
- [ ] Create a free account at **expo.dev**. (Optional) create an **organization** and invite teammates.
- [ ] Install and log in:
```bash
npm i -g eas-cli
eas login
eas whoami
```
- [ ] Node must be 22.13+ (you have v26: fine). Check `node -v`.

#### A2 · Link the project to EAS · P0 · 10 min
```bash
cd C:\Users\visha\OneDrive\Desktop\WinterHack_Amazon\ShelterGraphWinter\app
eas init
```
- [ ] Because you use `app.config.ts` (dynamic config), EAS may **not** write the project ID automatically. If it prints a block with `extra.eas.projectId`, copy it into `app.config.ts` (see APK-C).
- [ ] Commit `eas.json` and the config change.

#### A3 · Phone preparation · P0 · 10 min
- [ ] Android 8 or newer recommended.
- [ ] Settings → About phone → tap **Build number** 7 times → enable **Developer options** → turn on **USB debugging** (needed only for `adb` logs).
- [ ] Keep Wi-Fi on for downloading the APK.

#### A4 · (Optional) Android platform-tools · P2 · 15 min
For `adb install` and logs. Install with `winget install Google.PlatformTools`, then `adb devices`.

---

### APK-B · Pre-flight audit (catch problems before the 20-minute cloud build)

Cloud builds fail late and slowly. These checks find the same problems in minutes.

#### B1 · Run the same checks as your CI · P0 · 20 min
Your `ci.yml` app job runs these. Run them locally in `app/`:
```bash
npm ci
npm run tokens:check
npx eslint .
npx prettier --check .
npx tsc --noEmit
npx vitest run
```
- [ ] All pass. (If a script name differs, check `package.json`.)
- [ ] Fix any `no-literal-string` or type errors now; the build bundles all code.

#### B2 · Dependency and config health · P0 · 15 min
```bash
npx expo-doctor
npx expo install --check
```
- [ ] `expo-doctor` shows no failing checks.
- [ ] `expo install --check` lists nothing to fix (or accept its suggested versions).
- [ ] Config loads: `npx expo config --type public` prints JSON with no error.
- [ ] `expo-screen-capture` is **not** in `plugins` (earlier fix). Only packages that ship a config plugin belong there.

#### B3 · Reproduce the native build steps locally · P0 · 15 min
```bash
npx expo export --platform android
```
- [ ] Succeeds. This is the exact "Bundle JavaScript" step of the cloud build; any `Unable to resolve module` error appears here in 1 minute instead of 20.
```bash
npx expo prebuild --platform android --clean --no-install
```
- [ ] Succeeds. It runs all config plugins (the step that previously crashed on `expo-screen-capture`). It creates an `android/` folder.
- [ ] Make sure `android/` and `ios/` are in `.gitignore` (EAS regenerates them from your config). Then delete the folders or leave them ignored.

#### B4 · Remove dev-only things from the release path · P0 · 30 min
- [ ] Search for hard-coded URLs/IPs: `findstr /s /n /i "localhost 127.0.0.1 192.168. 10.0.2.2" src\*.ts src\*.tsx`. Replace with env variables.
- [ ] Add `EXPO_PUBLIC_ENABLE_DEV_PANEL` (`true`/`false`) and make the dev panel, design gallery and the role "demo console" respect it. In the live build the role comes from Cognito, not a chooser.
- [ ] Remove `console.log` of requests/assignments/locations (privacy rule J7 in `TASK.md`).
- [ ] Make sure no test passwords or tokens are in code, fixtures or `.env.example`.

#### B5 · Assets complete · P0 · 20 min
- [ ] `icon` 1024×1024 PNG (no transparency for iOS; fine for Android).
- [ ] `adaptive-icon` foreground 1024×1024 PNG with the logo inside the **center ~66%** (Android crops the edges). Background color = navy `#0B2A4A`.
- [ ] Splash image/colors from the theme.
- [ ] Fonts (Instrument Sans, JetBrains Mono, Noto Sans Devanagari) load through `expo-font`/`@expo-google-fonts`, so they are bundled in the APK.
- [ ] All asset files are **committed to git** (EAS builds only what's in the repo).

#### B6 · Secrets scan of the bundle · P0 · 15 min
```bash
npx expo export --platform android
findstr /s /i /m "AKIA aws_secret_access_key BEGIN PRIVATE secret" dist\*
```
- [ ] No matches for secret-looking text. (`EXPO_PUBLIC_*` values are visible to anyone by design: only public IDs, URLs and **restricted** keys belong there.)

---

### APK-C · App configuration (`app/app.config.ts`)

#### C1 · Final config · P0 · 45 min
Keep your existing `slug` and `scheme` values (changing the slug breaks the EAS link; Cognito callbacks use `sheltergraph://`). Use this as the shape:

```ts
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'WinterLink',
  slug: 'winterlink',                    // KEEP the slug you already have
  scheme: 'sheltergraph',                // must match the Cognito callback URLs
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/images/icon.png',

  android: {
    package: 'com.crunchhack.winterlink',          // decision D1
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#0B2A4A',
    },
    config: {
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY },
    },
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
    // Optional: drop permissions you don't use (test the app after adding)
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },

  web: { bundler: 'metro', output: 'single', favicon: './assets/images/favicon.png' },

  plugins: [
    'expo-router',
    'expo-web-browser',
    'expo-secure-store',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F3F7FB', image: './assets/images/splash-icon.png' }],
    ['expo-location', {
      locationWhenInUsePermission:
        'WinterLink uses your location only while the app is open, to find nearby shelters.',
      isAndroidBackgroundLocationEnabled: false,   // foreground only (product rule)
    }],
    // NOT here: expo-screen-capture (no config plugin; import it in code instead)
  ],

  experiments: { typedRoutes: true },
  extra: { eas: { projectId: '<paste from eas init>' } },
});
```
- [ ] Match asset file names to what's actually in `assets/`.
- [ ] **Location rule:** the app asks only for foreground location (plan rule). Confirm no `ACCESS_BACKGROUND_LOCATION` appears after prebuild: `findstr /i "BACKGROUND_LOCATION" android\app\src\main\AndroidManifest.xml` returns nothing.
- [ ] `npx expo config --type public` works, and `npx expo prebuild --platform android --clean --no-install` still works.
- [ ] (Optional, P2) Hindi app name on the launcher: look up "Localizing your app" in the Expo docs (`locales` key); verify it supports Android before relying on it.

**Done when:** prebuild succeeds and the manifest shows package `com.crunchhack.winterlink`, foreground location only.

---

### APK-D · EAS build profiles and environment variables

#### D1 · `eas.json` · P0 · 30 min
Run `eas build:configure` (choose Android) and then shape the file like this (keep the `cli` block the command generated, and adjust profile names if you prefer):

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "environment": "development"
    },
    "preview-demo": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "environment": "preview",
      "autoIncrement": true,
      "env": {
        "EXPO_PUBLIC_USE_MOCKS": "true",
        "EXPO_PUBLIC_ENABLE_DEV_PANEL": "true"
      }
    },
    "preview-live": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "environment": "preview",
      "autoIncrement": true,
      "env": {
        "EXPO_PUBLIC_USE_MOCKS": "false",
        "EXPO_PUBLIC_ENABLE_DEV_PANEL": "false"
      }
    },
    "production": {
      "autoIncrement": true,
      "environment": "production"
    }
  },
  "submit": { "production": {} }
}
```
- `buildType: "apk"` is what makes an installable APK. The default is `.aab` (Play Store only).
- `appVersionSource: "remote"` + `autoIncrement` lets EAS raise the Android `versionCode` each build, so a new APK installs over an older one.
- `development` is the build with the dev client (hot reload on a real device with native modules). Create it once; reuse it.

#### D2 · Environment variables · P0 · 30 min
Check the exact names in your `.env.example` and mirror them. Typical set:

| Variable | Value | Visibility in EAS | Used by |
|---|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `https://ou5j5z4cul.execute-api.ap-southeast-2.amazonaws.com/dev` | plaintext | live |
| `EXPO_PUBLIC_COGNITO_REGION` | `ap-southeast-2` | plaintext | live |
| `EXPO_PUBLIC_COGNITO_USER_POOL_ID` | `ap-southeast-2_xZ8y4kPdi` | plaintext | live |
| `EXPO_PUBLIC_COGNITO_CLIENT_ID` | from Cognito console / stack outputs | plaintext | live |
| `EXPO_PUBLIC_COGNITO_DOMAIN` | `winterlink-<accountId>-dev.auth.ap-southeast-2.amazoncognito.com` | plaintext | live |
| `GOOGLE_MAPS_ANDROID_API_KEY` | your restricted key | sensitive/secret | map in APK |

- [ ] Create them in the **preview** environment:
```bash
eas env:create --environment preview --name EXPO_PUBLIC_API_BASE_URL --value "https://ou5j5z4cul.execute-api.ap-southeast-2.amazonaws.com/dev" --visibility plaintext
eas env:create --environment preview --name GOOGLE_MAPS_ANDROID_API_KEY --value "<key>" --visibility secret
```
(or add them in the Expo dashboard: Project → Environment variables).
- [ ] **Where to get the Cognito client ID:** `aws cloudformation describe-stacks --stack-name sheltergraph-dev --region ap-southeast-2 --query "Stacks[0].Outputs"` or Cognito console → User pool → App clients → `winterlink-mobile-dev`.
- [ ] `EXPO_PUBLIC_*` values are compiled into the app. **Never** put AWS secret keys, passwords or tokens there. `eas env:pull` lets you check the values later.
- [ ] After changing any variable you must **rebuild**; the APK cannot read new values later.

---

### APK-E · Google Maps key, SHA-1 and signing

#### E1 · Create the Google Maps key · P0 · 20 min
- [ ] Google Cloud Console → project → enable **Maps SDK for Android** → create an **API key**. Billing must be enabled (there's a free monthly credit).
- [ ] Initially leave it unrestricted for the first test only; restrict it in E3 right after.

#### E2 · Get the build's SHA-1 · P0 · 10 min (after the first EAS build)
```bash
eas credentials --platform android
```
Choose the profile (preview) → Keystore → it displays the **SHA1 Fingerprint**. Copy it.

#### E3 · Restrict the key · P0 · 10 min
- [ ] Application restriction: **Android apps** → package `com.crunchhack.winterlink` + the SHA-1 from E2.
- [ ] API restriction: **Maps SDK for Android** only.
- [ ] If the map is blank/gray in the APK, 90% of the time the package name or SHA-1 doesn't match, or billing/API isn't enabled.

#### E4 · Back up the keystore · P1 · 5 min
```bash
eas credentials --platform android
```
→ Download the keystore and save it in a private place (**not in git**). If it's lost you can't ship an update that installs over the old app. (For the hackathon you could just uninstall and reinstall, so P1, not P0.)

> **Web map key (separate):** the browser build uses the MapLibre tile key from `TASKS_V3.md` (MAP-6). Your backend is in **ap-southeast-2 (Sydney)**, so create that Amazon Location key in the same region and use `https://maps.geo.ap-southeast-2.amazonaws.com/...` (verify the exact URL in the AWS docs). Earlier plans said Mumbai; the deployed stack is Sydney.

---

### APK-F · Login (Cognito) in the APK

Expo Go can't test this (it doesn't own your `sheltergraph://` link). The APK can.

#### F1 · Check the app side · P0 · 20 min
- [ ] Sign-in uses Authorization Code + PKCE with the hosted UI domain and scopes `openid` and `winterlink/api`.
- [ ] Redirect URI in code resolves to **exactly** `sheltergraph://auth/callback` (the logout one is `sheltergraph://auth/logout`). Print `makeRedirectUri` once in a dev build to verify.
- [ ] `WebBrowser.maybeCompleteAuthSession()` is called at app start.
- [ ] After login the app calls `GET /me` and routes by role (community/coordinator/responder).
- [ ] Tokens stored with `expo-secure-store`; sign-out clears them.
- [ ] A 401 from the API sends the user back to sign-in.

#### F2 · Check the Cognito side (Shresth) · P0 · 10 min
- [ ] The app client `winterlink-mobile-dev` allows callback `sheltergraph://auth/callback` and logout `sheltergraph://auth/logout` (it already does per `infra/template.yaml`).
- [ ] Demo users exist (`scripts/provision-demo-users.py`): the three roles' accounts. Passwords are shared **privately**, never in the repo or README.
- [ ] Any change to Cognito in `template.yaml` is blocked by your deploy pipeline on purpose. If a change is ever needed, Shresth runs the change set manually.

#### F3 · Test each role on the phone · P0 · 20 min
- [ ] Community account → sees community tabs only.
- [ ] Coordinator account → sees the console.
- [ ] Responder account → sees only their own assignments.
- [ ] A wrong password and an expired session show clear messages (in English and Hindi).

---

### APK-G · Build, install and smoke test

#### G1 · First build: demo profile · P0 · 40 min (mostly waiting)
```bash
cd app
eas build --platform android --profile preview-demo
```
- [ ] First run: **Generate a new Android Keystore? → Yes.**
- [ ] Wait for "Build finished"; open the link (or QR) on the phone, download the APK, install (allow "Install unknown apps" for your browser).
- [ ] If the queue is long on the free plan, keep working on other tasks. Check status with `eas build:list`.

#### G2 · Smoke test (demo APK) · P0 · 20 min
- [ ] App opens (no white screen), fonts correct, role screen shows.
- [ ] Language toggle switches EN ↔ हिं, and survives closing and reopening the app.
- [ ] Community: shelter list shows, request wizard works, status screen shows "waiting to be checked".
- [ ] Location permission prompt appears once, foreground only. Deny it: the manual pin path works.
- [ ] Airplane mode: the stale/offline banner shows and nothing crashes.
- [ ] Rotate / font scale 1.3: no broken layout.

#### G3 · Add maps and build the live profile · P0 · 50 min
- [ ] Add the SHA-1 (E2/E3), then:
```bash
eas build --platform android --profile preview-live
```
- [ ] Install over/next to the demo app (different builds of the same package replace each other; uninstall first if Android says "App not installed").
- [ ] Map shows tiles and shelter markers; tapping a marker opens the shelter sheet.
- [ ] Sign in with each demo role (APK-F3).
- [ ] Submit a request as community → coordinator sees it → verify → plan → approve → responder updates status. Everything uses the Sydney API, so latency is higher: loading states must look right.

#### G4 · Read logs if something breaks · P1
```bash
adb logcat *:S ReactNativeJS:V
```
Reproduce the problem and read the JS errors. For native crashes use `adb logcat *:E`.

---

### APK-H · Package the release

#### H1 · Name, checksum, upload · P0 · 20 min
- [ ] Download the APKs from the EAS build page and rename: `WinterLink-v1.0.0-demo.apk`, `WinterLink-v1.0.0-live.apk`.
- [ ] Checksums: `certutil -hashfile WinterLink-v1.0.0-live.apk SHA256`
- [ ] GitHub → Releases → new tag `app-v1.0.0` → upload both APKs → paste checksums and short notes. **Don't commit APKs into the repo.**

#### H2 · README install section · P0 · 20 min
Add to `README.md` (short, both languages if you like):
```
## Install (Android)
1. Open the Releases page on your phone and download WinterLink-v1.0.0-demo.apk.
2. Tap the file. If Android asks, allow "Install unknown apps" for your browser.
3. Open WinterLink. The demo build needs no login and uses sample data.
4. Live build (WinterLink-v1.0.0-live.apk): sign in with the demo accounts supplied privately.
Note: Prototype with synthetic data. In a real emergency call local emergency services.
```
- [ ] Add device tested (model, Android version), build date, and the checksum.
- [ ] Screenshots from the installed APK (English and Hindi) go in `docs/screens/`.

#### H3 · Evidence for the submission · P1 · 20 min
- [ ] 30–60 s screen recording on the real phone: install → open → request → status.
- [ ] Record the build profile, `versionCode`, build date in `docs/release-notes.md`.

---

### APK-I · (Optional) Automate builds with GitHub Actions

Your existing `deploy.yml` is for the backend (AWS OIDC). Keep it separate and add a mobile workflow.

#### I1 · Expo token · P1 · 10 min
- [ ] expo.dev → Account settings → **Access tokens** → create one → GitHub repo → Settings → Secrets → `EXPO_TOKEN`.

#### I2 · `.github/workflows/mobile-build.yml` · P1 · 40 min
```yaml
name: Mobile build
on:
  workflow_dispatch:
    inputs:
      profile:
        type: choice
        description: EAS profile
        default: preview-live
        options: [preview-demo, preview-live]
  push:
    tags: ['app-v*']

jobs:
  build:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: app
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: app/package-lock.json
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: npm ci
      - run: npx tsc --noEmit
      - run: eas build --platform android --profile ${{ inputs.profile || 'preview-live' }} --non-interactive --no-wait
```
- [ ] It starts the cloud build and exits; the APK link appears on expo.dev.
- [ ] Doesn't touch the AWS deploy workflow. Backend deploys still follow your change-set rules.

---

### APK-J · Local build fallback (no Expo cloud)

Use when the EAS queue is too slow or you hit the free build limit. Windows can't run `eas build --local`, so use Gradle directly.

#### J1 · Setup · P2 · 1 h
- [ ] Install JDK 17: `winget install EclipseAdoptium.Temurin.17.JDK`
- [ ] Install **Android Studio**, open SDK Manager, install Android SDK Platform (latest) and Build-Tools; set `ANDROID_HOME` to the SDK folder.
- [ ] **Move the repo out of OneDrive**, e.g. `C:\dev\ShelterGraphWinter` (OneDrive sync and long paths break Gradle).
- [ ] Enable long paths (admin PowerShell): `reg add HKLM\SYSTEM\CurrentControlSet\Control\FileSystem /v LongPathsEnabled /t REG_DWORD /d 1 /f`
- [ ] Put these in the environment: `GOOGLE_MAPS_ANDROID_API_KEY`, and the `EXPO_PUBLIC_*` values (or a local `.env`).

#### J2 · Build · P2 · 30 min
```bash
cd app
npx expo prebuild --platform android --clean
cd android
gradlew assembleRelease
```
- [ ] Output: `android\app\build\outputs\apk\release\app-release.apk`
- [ ] This APK is signed with a default/debug key: fine for demos, **not** for Google Play.
- [ ] If Gradle runs out of memory, add `org.gradle.jvmargs=-Xmx4g` to `android/gradle.properties`.

---

### APK-W · (Optional) Web link for judges

Only if you want a no-install option. Uses the mock/demo mode (no login) unless Cognito gets a web callback.

#### W1 · Export and host · P2 · 1 h
```bash
cd app
npx expo export --platform web      # creates dist/
```
- [ ] Host `dist/` on Netlify, Vercel, Amplify Hosting or `eas deploy`. Add a "send everything to `index.html`" rewrite so refresh works (Netlify: `public/_redirects` with `/* /index.html 200`).
- [ ] Set env vars on the host (mock mode on, map style URL for the web map).
- [ ] Add the hosted domain to the Amazon Location key's allowed referrers, or the map is blank.
- [ ] Live Cognito login on web needs an `https://<domain>/auth/callback` callback added to the app client in `infra/template.yaml`. That's a Cognito change: Shresth must run it as a manual change set. Skip it and use demo mode for web.

---

### APK-K · Troubleshooting table

| Symptom | Likely cause | Fix |
|---|---|---|
| Build fails in **"Bundle JavaScript"** with `Unable to resolve module` | A missing/renamed file or a package not installed | Reproduce with `npx expo export --platform android`; fix imports; commit all files |
| Build fails in **prebuild / config plugin** step | A bad `plugins` entry (like `expo-screen-capture` earlier) | Run `npx expo prebuild --platform android --clean --no-install` locally; remove or fix the plugin |
| Build fails in **Gradle** (`Run gradlew`) | Native dependency version mismatch | `npx expo install --check`; read the first red error in the EAS log |
| APK installs but **white/blank screen** | JS crashed at startup: missing env var, font load, bad import | `adb logcat *:S ReactNativeJS:V`; check env variable names match `.env.example` |
| **"App not installed"** | A previous install has a different signature, or lower versionCode | Uninstall the old app, install again; keep `autoIncrement` on |
| **"There was a problem parsing the package"** | Incomplete download or a `.aab` instead of APK | Re-download; confirm `buildType: "apk"` |
| **Map gray/blank** | Google key missing, restricted to the wrong package/SHA-1, billing/API disabled | Redo APK-E; check `GOOGLE_MAPS_ANDROID_API_KEY` is set in the **preview** environment |
| **Login: redirect_mismatch** | Redirect URI in code ≠ Cognito callback | Make the app produce exactly `sheltergraph://auth/callback` |
| **Login returns to a blank page** | `scheme` missing/different in `app.config.ts` | Set `scheme: 'sheltergraph'`, rebuild |
| **"Network request failed"** | API base URL missing the `/dev` stage, wrong region, or phone offline | Open the URL + `/health` in the phone's browser; should return 200 |
| Hindi shows boxes | Devanagari font not bundled or not loaded | Check font loading in `_layout.tsx`; rebuild |
| Location never works | Permission denied / services off | Settings → Apps → WinterLink → Permissions; test with a real GPS fix |
| Free plan says build limit reached | Monthly EAS limit | Wait for reset, use a teammate's org account, or APK-J local build |

---

## 3. Final checklist

**Before the build**
- [ ] CI-style checks pass (APK-B1), `expo-doctor` clean, `expo export` and `prebuild` succeed.
- [ ] `app.config.ts`, icons, `eas.json`, env vars all set; no secrets in the bundle.
- [ ] Package name final (D1), keystore generated by EAS.

**After the build**
- [ ] Demo APK works with no login on a real phone.
- [ ] Live APK: login for all 3 roles, map visible, request → admission loop works against the Sydney API.
- [ ] Language toggle works everywhere; Hindi shows correctly.
- [ ] GPS denial and airplane mode handled; no crashes.
- [ ] APKs renamed, checksummed and uploaded to a GitHub Release; README install steps added.
- [ ] Screenshots and a short screen recording saved.

**Done when:** a teammate who has never seen the project can install the APK from the Release page and complete a request on their own phone in under 5 minutes.

## 4. Risks and cut order

| Risk | Fallback |
|---|---|
| EAS queue/limit | Local Gradle build (APK-J) or teammate's Expo org |
| Google key/billing delays | Ship `preview-demo` first; map works in Expo Go as a stopgap; switch to MapLibre native later |
| Cognito changes needed | Use demo mode; schedule Shresth's change set |
| Time | Do APK-A → B → C → D → G1 (demo build) first. Everything after is improvement |

**Cut order if short on time:** APK-W (web) → APK-I (CI) → APK-J (local build) → E4 keystore backup → H3 evidence.
**Never cut:** B3 (export + prebuild check), B6 (secrets scan), G2 smoke test, H2 install instructions.