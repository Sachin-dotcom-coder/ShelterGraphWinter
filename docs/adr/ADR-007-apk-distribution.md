# ADR-007: Android APK Build and Distribution

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Vishal (mobile/EAS), Shresth (AWS/Cognito & backend integration)

## Decisions

| ID | Decision | Choice | Rationale |
|---|---|---|---|
| D1 | Android application ID & slug | Package `com.crunchhack.sheltergraph`, slug `sheltergraph`, scheme `sheltergraph` | Preserves existing Maestro flows (`app/.maestro/*.yaml`), `docs/setup-android.md`, and Cognito OAuth redirect URIs (`sheltergraph://auth/callback`, `sheltergraph://auth/logout`). |
| D2 | Expo build ownership | Team Expo organization / Vishal's EAS account (`eas init` to populate `extra.eas.projectId`) | Enables cloud APK builds via EAS without local Android Studio requirements; `app/eas.json` tracks shared profiles. |
| D3 | Distribution build profiles | `preview-demo` (`EXPO_PUBLIC_USE_MOCKS=true`) and `preview-live` (`EXPO_PUBLIC_USE_MOCKS=false` pointing to Sydney `ap-southeast-2` API & Cognito) | Separates an offline/self-contained judge demo APK from the authenticated AWS-backed APK while both output installable `.apk` binaries (`buildType: "apk"`). |
| D4 | Dev panel visibility in builds | Controlled via `EXPO_PUBLIC_ENABLE_DEV_PANEL` (`true` in `development`/`preview-demo`, `false` in `preview-live`/`production`) | Prevents synthetic role-switcher / fault-injection controls from appearing in live Cognito-authenticated release builds. |
| D5 | Android signing | EAS-managed keystore generated on first cloud build and backed up outside Git (`eas credentials --platform android`) | Avoids committing keystores or secrets to Git while ensuring consistent upgrade signatures. |
| D6 | Distribution channel | Direct APK upload to GitHub Releases (`app-v1.0.0` tag) with SHA-256 checksums and install guide | Fastest hackathon-appropriate distribution without Play Store review overhead. |
| D7 | Release version | `1.0.0` in `app/app.config.ts` and `app/app.json` | Clean submission version for the initial `WinterLink-v1.0.0-*.apk` releases. |

## Location & Security Guardrails

- Foreground-only location (`ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` via `expo-location` with `isAndroidBackgroundLocationEnabled: false`).
- `ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE_LOCATION`, `RECORD_AUDIO`, and `SYSTEM_ALERT_WINDOW` are explicitly listed in `android.blockedPermissions`.
- Google Maps API key is injected only through `GOOGLE_MAPS_ANDROID_API_KEY` (restricted to package `com.crunchhack.sheltergraph` + EAS keystore SHA-1) and never hardcoded in JS/TS or committed to `.env.example`.
