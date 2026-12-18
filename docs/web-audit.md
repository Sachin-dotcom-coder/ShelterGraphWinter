# Web Compatibility Audit (WEB-4)

Web is used for layout checks and rapid copy/navigation verification only. Maps, GPS, secure storage (`expo-secure-store`), screen capture protection (`FLAG_SECURE`), and TalkBack focus behavior are verified on Android.

## Phone-Only API Grep Results
- `react-native-maps`: isolated strictly to `*.native.tsx` (`WinterMap.native.tsx`, `MapMarkers.native.tsx`, `RouteLine.native.tsx`, `GridLayer.native.tsx`) plus `import type` in `mapStyles.ts` and `src/shims/react-native-maps.web.js` + Metro resolver fallback.
- `findNodeHandle` / `AccessibilityInfo.setAccessibilityFocus`: isolated to `src/lib/a11y.ts` (`focusForScreenReader`), guarded by ESLint `@typescript-eslint/no-restricted-imports`.
- `BackHandler`: guarded with `Platform.OS === "web"` early return in `src/components/ui/BottomSheet.tsx`.
- `expo-secure-store`: guarded with `Platform.OS === "web"` (`localStorage` fallback) in `src/auth/AuthProvider.tsx`.
- `expo-screen-capture`: isolated to `src/features/responder/useScreenCaptureGuard.native.ts` with no-op `useScreenCaptureGuard.ts` fallback on web.
- `android_hyphenationFrequency` & `tabIndex`: `Text.tsx` guards `android_hyphenationFrequency` to `Platform.OS === "android"`; `BottomSheet.tsx` passes `tabIndex={-1}` on `Platform.OS === "web"`.

## Route Verification Matrix

| route | error | fix | status |
|---|---|---|---|
| `/community` | Previously `react-native-maps` & `findNodeHandle` in `BottomSheet` | `WinterMap.tsx` web notice + Metro shim; `focusForScreenReader` in `BottomSheet.tsx` | Pass |
| `/community/request` | None after `@/` Metro fix & `BottomSheet` fix | `WinterMap.tsx` center pin fallback (`Choose on map`) | Pass |
| `/community/location` | None (foreground GPS falls back to manual map pin) | `location/foreground.ts` graceful fallback + center pin button | Pass |
| `/community/my-status` | None | Platform-safe status timeline and sheet | Pass |
| `/community/shelter/[id]` | None | `BottomSheet` uses `focusForScreenReader` | Pass |
| `/coordinator` | Previously `ButtonPrimary` double-mount on `PlanScreen` when active plan shown | Second action uses `ButtonSecondary`; `BottomSheet` web-safe | Pass |
| `/coordinator/map` | None | `WinterMap.tsx` web fallback notice | Pass |
| `/coordinator/plan` | Double `ButtonPrimary` warning when active plan present | Switched re-generate action to `ButtonSecondary` | Pass |
| `/coordinator/shelters` | None | `BottomSheet` web-safe | Pass |
| `/coordinator/lab` | None | Platform-safe simulation screen | Pass |
| `/responder` | `expo-screen-capture` native-only | `useScreenCaptureGuard.ts` web no-op + `BottomSheet` web-safe | Pass |
| `/responder/map` | None | `WinterMap.tsx` fallback notice | Pass |
| `/responder/me` | None | Platform-safe shift summary & opt-in toggle | Pass |
| `/dev/gallery` | `<ScreenRedGuardProvider>` warned on showcase examples | Removed red-guard wrapper on gallery showcase | Pass |
| `/dev/panel` | None | Synchronous scenario store state works on web | Pass |
