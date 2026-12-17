# Map Performance Harness Report (D9 / L3)

Harness implementation: `app/src/features/map/PerfBenchScreen.tsx` (`/dev/perf-bench`) and `app/src/features/map/useClusteredPoints.ts`.

## Optimization Techniques Implemented
- **Spatial clustering (`supercluster`):** Points above threshold (24) cluster into square black count markers per layer; tapping zooms to expansion bounds.
- **Marker memoization:** `ShelterMapMarker`, `ClusterMapMarker`, `TeamMapMarker`, `RequestCoarseMarker`, and `PickupPinMarker` are `React.memo`-wrapped with `tracksViewChanges={false}` on `react-native-maps` `<Marker>`.
- **Derived state memoization:** `useClusteredPoints` and `buildCoarseDemandGrid` memoize GeoJSON/cluster indices by region and data inputs.

## Benchmark Table (Template — Populate After Physical Android Release Build Run)
| Device | Build Type | Map Library | Sample Size | Cluster Compute (JS) | Selection Commit | Frame Drops (`gfxinfo`) | Notes |
|---|---|---|---|---|---|---|---|
| Target Android Phone (360×800) | release | `react-native-maps` 1.29.11 | 100 | Pending device run | Pending device run | Pending device run | Run via `/dev/perf-bench` |
| Target Android Phone (360×800) | release | `react-native-maps` 1.29.11 | 500 | Pending device run | Pending device run | Pending device run | Target < 100 ms selection |
| Target Android Phone (360×800) | release | `react-native-maps` 1.29.11 | 1,000 | Pending device run | Pending device run | Pending device run | Stress profile |
