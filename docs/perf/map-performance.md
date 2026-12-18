# Map Performance Harness Report (D9 / MAP-10)

Harness implementation: `app/src/features/map/PerfBenchScreen.tsx` (`/dev/perf-bench`) and pure spatial/GeoJSON helpers in `app/src/features/map/geo.ts`.

## Optimization Techniques Implemented
- **Spatial clustering (`supercluster`):** Points above threshold (24) cluster in `clusterMarkers(...)` per viewport zoom/bounds; tapping a cluster zooms into its expansion level.
- **DOM & native marker diffing:**
  - Web (`WinterMap.web.tsx` via `maplibre-gl` `6.22.0`): diffs markers by `id` (`markersMapRef`) and updates GeoJSON sources (`linesToGeoJson`, `cellsToGeoJson`, `circlePolygon`) in place.
  - Native (`WinterMap.native.tsx` via `react-native-maps` `1.29.11`): keeps `tracksViewChanges` `true` until first layout (`onLayout`), then flips to `false` to prevent frame drops while still rendering custom Solar SVG icons reliably.
- **Derived state memoization:** All 6 map screens (`SheltersHomeScreen`, `ShelterDetailScreen`, `LocationConfirmScreen`, `OperationalMapScreen`, `ResponderMapScreen`, `ResilienceLabScreen`) memoize `markers`, `lines`, `cells`, and `center` via `useMemo`.

## Benchmark Table (Template — Populate After Physical Device & Browser Run)
| Environment | Build / Renderer | Sample Size | Cluster Compute (JS) | Selection Commit | Notes |
|---|---|---|---|---|---|
| Browser (Chrome Desktop) | `maplibre-gl` 6.22.0 (`WinterMap.web.tsx`) | 100 | Pending browser run | Pending browser run | Measure on `/dev/perf-bench` |
| Browser (Chrome Desktop) | `maplibre-gl` 6.22.0 (`WinterMap.web.tsx`) | 500 | Pending browser run | Pending browser run | Verify smooth ResizeObserver & pan |
| Target Android Phone (360×800) | `react-native-maps` 1.29.11 (`WinterMap.native.tsx`) | 100 | Pending device run | Pending device run | Verify `tracksViewChanges` settles |
| Target Android Phone (360×800) | `react-native-maps` 1.29.11 (`WinterMap.native.tsx`) | 500 | Pending device run | Pending device run | Target < 100 ms selection |
| Target Android Phone (360×800) | `react-native-maps` 1.29.11 (`WinterMap.native.tsx`) | 1,000 | Pending device run | Pending device run | Stress profile |
