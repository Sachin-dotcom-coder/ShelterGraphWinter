# ADR-001: Map Library Selection

- **Status:** Accepted (Pending physical-device benchmark refinement in D1/D9)
- **Owner:** Vishal
- **Date:** 2026-12-18

## Context
WinterLink requires a grayscale basemap on Android/iOS with square markers, solid 2px road polylines, dashed 2px (6/4) straight-line estimate connectors, a draggable pickup pin, and coarse square grid cells at 4 discrete opacity steps without gradients.

## Decision
Use `react-native-maps` (Google provider on Android with custom grayscale `customMapStyle` JSON) wrapped behind `src/features/map/WinterMap.tsx`, with `@maplibre/maplibre-react-native` as the drop-in provider swap if Google Maps key provisioning or `lineDashPattern` / polygon frame rate fails on low-end Android hardware. Always pair the map with a list-only fallback (`MAP UNAVAILABLE · USE LIST`).

## Trade-offs & Attribution
- `react-native-maps` works smoothly in Expo prebuild/dev-client with `PROVIDER_GOOGLE` and custom JSON styling, and supports `<Polygon>` and `<Polyline lineDashPattern={[6, 4]}>`.
- MapLibre avoids Google Maps API keys and scales better at >300 polygons via vector layers, at the cost of native tile source config.
- Provider attribution (`MAP DATA © GOOGLE / SYNTHETIC OVERLAY`) is always pinned in a footer `caption` strip.
