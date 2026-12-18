# ADR-001 · Map Rendering Architecture (Web & Mobile)

- **Status:** Accepted (Updated V3)
- **Date:** 2026-12-18

## Context
WinterLink requires a responsive, Theme v2-aligned interactive map across **both** the Expo Web console (used by coordinators, testers, and mobile browsers) and Android/iOS (`react-native-maps` inside Expo Go and EAS/dev builds), sharing one data-driven TypeScript API (`WinterMapProps`).

## Renderer Matrix
| Platform | File | Library | Tiles / Style | Clustering & Geo |
|---|---|---|---|---|
| Android / iOS | `app/src/features/map/WinterMap.native.tsx` | `react-native-maps` (`1.29.11`, `PROVIDER_GOOGLE`) | `winterMapStyle.ts` (pale icy water `#c9ddf2`, cool gray land `#eef2f6`, muted roads, no POI) | `src/features/map/geo.ts` (`supercluster`) |
| Web | `app/src/features/map/WinterMap.web.tsx` | `maplibre-gl` (`6.22.0`, lazy `import()` in `useEffect`) | `EXPO_PUBLIC_MAP_STYLE_URL` (Amazon Location v2 Monochrome) or OSM grayscale fallback (`mapConfig.ts`) | `src/features/map/geo.ts` (`supercluster`, GeoJSON `[lng, lat]`) |
| SSR / Error Fallback | `app/src/features/map/WinterMap.tsx` + error banner | React Native `View` + `NoticeBanner` | N/A | Auto-switches to list view on WebGL/tile/10s load errors |

## Why Two Renderers
- `react-native-maps` renders natively on Expo Go for Android without requiring a custom native prebuild during hackathon iteration, while supporting custom Google JSON styles (`winterMapStyle.ts`) and optional `GOOGLE_MAPS_ANDROID_API_KEY` for dev/release builds.
- `maplibre-gl` (`6.22.0`) renders hardware-accelerated raster/vector basemaps, GeoJSON route/demand layers, and keyboard/screen-reader-accessible DOM markers (`SOLAR_SVG_BODIES`) in the browser with a clean ResizeObserver and Vite/Vitest SSR-safe lazy dynamic import.
- Unifying under `@maplibre/maplibre-react-native` remains a straightforward post-hackathon path once all testing moves off Expo Go onto custom dev clients.

## Tile Source & Isolation Rules
- **Recommended tile source:** Amazon Location Service Maps v2 (`Monochrome` descriptor in `ap-south-1`, HTTP referrer-restricted client API key via `EXPO_PUBLIC_MAP_STYLE_URL`).
- **Dev fallback:** OpenStreetMap raster tiles desaturated via MapLibre paint (`raster-saturation: -1`).
- **Import boundaries (enforced by ESLint):**
  - `react-native-maps` runtime imports are forbidden outside `*.native.{ts,tsx}`.
  - `maplibre-gl` runtime imports are forbidden outside `*.web.{ts,tsx}`.
  - Pure `geo.ts` helpers contain zero React or map library imports.
- **Note:** Web MapLibre rendering and phone Google Maps rendering use different engines — verify visual legibility and marker interactions on both platforms.
