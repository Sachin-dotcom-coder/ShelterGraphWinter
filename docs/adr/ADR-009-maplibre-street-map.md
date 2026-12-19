# ADR-009: Unified MapLibre Street Map (Android & Web)

- **Status:** Accepted
- **Date:** 2026-12-19
- **Context:** Previously the Android build relied on `react-native-maps` (Google Maps provider), which required an unrestricted Google Maps Android SDK API key and crashed release APKs whenever the key was missing or misconfigured. Web already used `maplibre-gl`.
- **Decision:**
  - Replace `react-native-maps` with `@maplibre/maplibre-react-native` on Android/iOS and keep `maplibre-gl` on Web.
  - Default style uses OpenFreeMap Liberty (`https://tiles.openfreemap.org/styles/liberty`, configurable via `EXPO_PUBLIC_MAP_STYLE_URL`) patched at runtime via `patchLayer()` in `src/features/map/mapStyle.ts` with `design.md` v3 warm paper colors (`mapLand`, `mapWater`, `mapPark`, `mapBuilding`, `mapRoad`, `mapRoadCasing`, `mapLabel`) and noisy POI/transit layers hidden.
  - Fallback gracefully to offline-safe warm paper OSM raster tiles or list fallback if style fetch fails or `EXPO_PUBLIC_ENABLE_MAP=false`.
- **Consequences:** Zero Google Maps SDK dependencies or API keys remain in source code, `app.config.ts`, or EAS build environments. ESLint enforces `@maplibre/maplibre-react-native` only in `*.native.tsx` and `maplibre-gl` only in `*.web.tsx`.
