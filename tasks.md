# TASKS_V3.md — Role screen cleanup · 100% Hindi · Map on web AND app

**Project:** WinterLink (`ShelterGraphWinter/app`) · **Owner:** Vishal
**Builds on:** `TASKS_V2.md` (LANG-1…10, THEME, LITE), `FIX_react-native-maps-web.md`, `TASK.md` (D1–D9 map tasks)
**Task prefixes:** `ROLE-` role screen · `HI-` Hindi coverage · `MAP-` map on web + app

---

## 0. Where you are now (from your screenshot)

**Working:** the `EN | हिं` toggle, the header title (`विंटरलिंक`), the translated prototype banner, and the rounded theme.

**Not working:**
1. The paragraph "Three role-based consoles share one contract…" is still there.
2. Most text is still English (`CHOOSE ROLE OR SIGN IN`, `MODE`, `ACTIVE ROLE`, `SYNTHETIC MOCKS`, role chips, buttons, Cognito texts, Dev panel button). Those strings are **hard-coded** in the screen instead of going through `t('...')`. Only the strings that were extracted into the locale files switch language, which is why only 2 things changed.
3. The map doesn't show on web. Right now web shows only the "map unavailable" notice (the fallback from `FIX_react-native-maps-web.md`).

### Order of work

| Step | Track | Time |
|---|---|---|
| 1 | ROLE-1 remove paragraph | 10 min |
| 2 | HI-1…HI-5 find and translate everything | 4–6 h |
| 3 | MAP-1…MAP-11 map on web and app | 8–10 h |
| 4 | QA both languages, web + phone (§4) | 1.5 h |

Do ROLE and HI before MAP: the map adds new text (legend, buttons, errors), and it's cheaper to translate it as you build.

---

## 1. ROLE — role / sign-in screen

### ROLE-1 · Remove the "three role-based consoles" paragraph · P0 · 10 min
- [x] Find the screen file (likely `src/app/index.tsx` or a `src/features/auth/RoleSelectScreen.tsx`). Search for it:
  `findstr /s /n /i "Three role-based" src\*.tsx src\*.ts`
- [x] Delete the `<Text>` that renders that paragraph, plus its unused style.
- [x] Remove its key from **both** `src/i18n/locales/en.ts` and `hi.ts` (otherwise the key checker will flag an unused key).
- [x] Re-check spacing: the title should sit directly above the Mode / Active role cells.

**Done when:** the screen shows title → mode/role cells → role chips → one red button → Cognito section, with no paragraph, in both languages.

### ROLE-2 · Optional cleanups on the same screen (recommended) · P1 · 30 min
These follow the "less text" rule from `TASKS_V2.md` (LITE):
- [x] The small kicker `SHELTERGRAPH MOBILE` uses the old name while the header says WinterLink. **Remove it** (or rename).
- [x] Remove forced uppercase on this screen (no `textTransform: 'uppercase'`, no ALL-CAPS strings in the locale file).
- [x] Group the Cognito block and the Dev panel button under a collapsed `Developer options` row (dev-only; hide in production builds).
- [ ] The bottom of the screen is empty; let the primary button sit lower or center the content (nice-to-have).

---

## 2. HI — everything in Hindi

### Why it's partial
`t('key')` only translates strings that are in the locale files. Anything typed directly in JSX, such as `<Text>MODE</Text>`, stays English. The fix is to **find every hard-coded string, move it to the locale files, and block new ones from being added**.

### HI-1 · Turn on the "no hard-coded text" lint rule · P0 · 45 min
- [x] `npm i -D eslint-plugin-i18next`
- [x] In `eslint.config.js` add (flat config):
```js
import i18next from 'eslint-plugin-i18next';

{
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/i18n/**', 'src/mocks/**', '**/*.test.{ts,tsx}', 'src/testing/**'],
  plugins: { i18next },
  rules: {
    'i18next/no-literal-string': ['error', { mode: 'jsx-text-only' }],
  },
}
```
- [x] Run `npx eslint src --rule` (or `npm run lint`). **Every error is a hard-coded string.** Save the list to `docs/hardcoded-strings.txt`.
- [x] After fixing JSX text, switch to `mode: 'all'` (this also catches props like `title="..."`, `placeholder`, `accessibilityLabel`) and fix those too.
- [x] Add a search for props the rule might miss:
  `findstr /s /n /i /r "title=\" label=\" placeholder=\" accessibilityLabel=\" accessibilityHint=\" Alert.alert" src\*.tsx`

**Done when:** `npm run lint` reports zero `no-literal-string` errors.

### HI-2 · Fix the role screen first (strings visible in your screenshot) · P0 · 1 h
Add these keys to `en.ts` and `hi.ts`, then replace the literals with `t(...)`. Hindi is a **draft, have a fluent speaker review it**. Keep brand and technical names (Cognito, `.env`, EN) as they are.

| Current English | Key | Hindi |
|---|---|---|
| SHELTERGRAPH MOBILE | *(remove, see ROLE-2)* | — |
| CHOOSE ROLE OR SIGN IN | `title.chooseRole` | भूमिका चुनें या साइन इन करें |
| MODE | `label.mode` | मोड |
| SYNTHETIC MOCKS | `label.demoData` | डेमो डेटा |
| ACTIVE ROLE | `label.activeRole` | सक्रिय भूमिका |
| COMMUNITY | `role.community` | समुदाय |
| COORDINATOR | `role.coordinator` | समन्वयक |
| RESPONDER | `role.responder` | बचावकर्मी |
| SYNTHETIC DEMO CONSOLE (NO LOGIN REQUIRED) | `label.demoConsole` | डेमो कंसोल (लॉगिन ज़रूरी नहीं) |
| OPEN COMMUNITY WORKSPACE | `btn.openRole` (`"{{role}} खोलें"`) | `{{role}} खोलें`, e.g. समुदाय खोलें |
| AUTHENTICATED STACK (COGNITO) | `label.signInSection` | साइन-इन (Cognito) |
| CONNECT A COGNITO STACK IN .ENV TO ENABLE LIVE SIGN-IN | `hint.connectCognito` | लाइव साइन-इन के लिए `.env` में Cognito जोड़ें |
| SIGN IN WITH COGNITO | `btn.signInCognito` | Cognito से साइन इन करें |
| DEV PANEL & DESIGN GALLERY | `btn.devPanel` | डेव पैनल और डिज़ाइन गैलरी |

For the role button use interpolation so one key serves all three roles:
```tsx
<Button label={t('btn.openRole', { role: t(`role.${activeRole}`) })} />
```

### HI-3 · Sweep every other screen · P0 · 3–4 h
Go screen by screen using the lint list from HI-1. Tick each when **every** visible string, placeholder, a11y label and error message goes through `t()`:

| Area | Strings to check |
|---|---|
| Community Home | hero caption, buttons, filter sheet, empty/error states, card pills (Open/Closed), "updated X min ago" |
| Shelter map + sheet | sheet buttons, legend, map errors, "beds free" |
| Shelter detail | all facts, "beds aren't held" note, directions text |
| Location confirm | permission messages, consent text, buttons, accuracy warnings |
| Request wizard | step titles, tiles (Me / Someone else), needs (family, wheelchair, medical, pet), validation errors |
| My Status | status titles, sentences, stepper labels, refresh, stale/offline notices |
| Coordinator | tab labels, queue rows, urgency, verify sheet, plan, approve/stale, closure, needs-review |
| Responder | next-job card, confirm sheet, statuses, location sharing |
| Lab | controls, event names, metric names |
| Shared | tab bar labels, top bar, back button label, banners, toasts, `Alert` texts, loading text |
| Dev panel / gallery | switch labels, scenario names (see HI-6) |

### HI-4 · Data-driven text (the part people forget) · P0 · 1.5 h
- [x] **Enums** (status, urgency, requirements, assignment status, plan status) → `statusMeta` / `reasonCopy` maps that return **translation keys**, never display strings.
- [x] **Mock fixtures** (`src/mocks`): descriptive text (suitability labels, notices, messages) must become keys. Shelter **names and addresses** stay as provided (not translated).
- [x] **Error codes** from the API envelope → translated messages; unknown code → a generic Hindi phrase + the raw code in mono.
- [x] **Plurals**: use `_one` / `_other` suffixes in both files (`bedsFree_one`, `bedsFree_other`), and always pass `count`.
- [x] **Units and time**: `3.2 km` → `3.2 किमी`, `14 min` → `14 मिनट`, `updated 2 min ago` → `2 मिनट पहले अपडेट हुआ`. Use Latin digits (`hi-IN-u-nu-latn`).
- [x] **Browser tab**: set `<title>` and `<html lang>` per language (web).

### HI-5 · Catch untranslated text automatically · P0 · 1.5 h
- [x] `scripts/i18n-check.ts` (add `make i18n-check` and run in CI) that fails when:
  1. a key exists in `en.ts` but not `hi.ts` (or the reverse),
  2. source code calls `t('some.key')` for a key that doesn't exist,
  3. a Hindi value is **identical** to the English value (likely untranslated), except an allowlist: `Cognito`, `.env`, `EN`, `GPS`, `API`, brand names.
- [x] Dev-only visibility: in `src/i18n/index.ts` set `saveMissing: true` and `missingKeyHandler` to `console.warn`, and `parseMissingKeyHandler: (k) => '⚠ ' + k` in development, so a missing translation is obvious on screen.
- [x] Add a test that renders each main screen in `hi` and asserts no `⚠` text.

### HI-6 · Dev-only screens · P1 · 45 min
Dev panel and design gallery are not user-facing, but you asked for everything, so translate them too. If time is short, translate at least the buttons and labels that appear in demos, and keep scenario names in English with `lang="en"` noted in the README.

### HI-7 · Hindi layout and font check · P0 · 1 h
- [ ] Every screen in Hindi at 360 dp and 320 dp width, font scale 1.3: no clipped matras (vowel marks), no overlapping chips, no cut-off buttons.
- [ ] Hindi has **no uppercase** and **no letter-spacing** (already set in LANG-2). Verify long titles wrap instead of truncating.
- [ ] The toggle pill label stays `EN | हिं` in both languages.

**HI done when:** with Hindi selected, walking every route (web + phone) shows no English words except the allowlist; `make i18n-check` and lint pass.

---

## 3. MAP — visible on web AND on the phone app

### 3.0 The plan in one picture
`react-native-maps` is phone-only; the browser can't run it. So we keep **one component, two renderers**:

| Platform | Renderer | File | Needs |
|---|---|---|---|
| Android / iOS | `react-native-maps` (Google provider) | `WinterMap.native.tsx` | Google Maps Android API key (dev build) |
| Web | **MapLibre GL JS** (`maplibre-gl`) | `WinterMap.web.tsx` | Map style/tile source (Amazon Location, or OSM for dev) |
| Fallback (no WebGL, no key, tiles fail) | notice + list view | `WinterMap.tsx` | nothing |

Both renderers receive the **same data props** (markers, lines, grid cells, user location). This replaces the earlier "markers as children" approach, because MapLibre can't render React children as markers.

> If you later want one library everywhere, use MapLibre Native (`@maplibre/maplibre-react-native`), but it only works in a dev build, not Expo Go. The split above works today in Expo Go (Android) and the browser.

### MAP-0 · Decision and ADR · P0 · 30 min
- [x] Write/update `docs/adr/ADR-001-map-library.md` with the table above, why two renderers, and the fallback.
- [x] Decide the tile source: **Amazon Location Service** (recommended: same AWS account as routing, has a Monochrome style that matches the theme) or OSM raster for development (see MAP-6).

### MAP-1 · Shared types (data-driven API) · P0 · 1 h
`src/features/map/WinterMap.types.ts`:
```ts
export type LatLng = { lat: number; lng: number };
export type MapMarkerKind = 'shelter' | 'team' | 'request' | 'pickup' | 'destination';

export type MapMarkerItem = LatLng & {
  id: string;
  kind: MapMarkerKind;
  closed?: boolean;
  label?: string;        // already translated, used for accessibility
  count?: number;        // for cluster markers
};

export type MapLineItem = {
  id: string;
  kind: 'route' | 'estimate';   // solid vs dashed
  points: LatLng[];
};

export type MapCellItem = {
  id: string;
  sw: LatLng;
  ne: LatLng;
  level: 0 | 1 | 2 | 3;         // 4 opacity steps for the coarse demand grid
};

export type WinterMapProps = {
  center: LatLng;
  zoom?: number;
  markers?: MapMarkerItem[];
  lines?: MapLineItem[];
  cells?: MapCellItem[];
  userLocation?: (LatLng & { accuracyMeters?: number }) | null;
  selectedId?: string | null;
  draggablePin?: LatLng | null;
  fitToContent?: boolean;
  onSelectMarker?: (id: string) => void;
  onMapPress?: (p: LatLng) => void;
  onPinMoved?: (p: LatLng) => void;
  onStatus?: (s: 'loading' | 'ready' | 'error') => void;
  testID?: string;
};
```
- [x] Remove the old children-based pieces: `MapMarkers.native.tsx` becomes an internal helper of `WinterMap.native.tsx`, and screens no longer pass `<MapMarkers/>` as children.

### MAP-2 · Shared pure helpers (tested) · P0 · 2 h
`src/features/map/geo.ts` (no React, no map library, used by both renderers):
- [x] `clusterMarkers(markers, zoom, bounds)` using `supercluster` (`npm i supercluster`), returns single markers + cluster markers (square/rounded with a count).
- [x] `linesToGeoJson(lines)`, `cellsToGeoJson(cells)`.
- [x] `circlePolygon(center, meters, steps = 48)` for the accuracy circle (web).
- [x] `boundsOf(points)` and `centerOf(points)`.
- [x] Unit tests: clustering result counts, GeoJSON shape (`[lng, lat]` order!), bounds for 1 point, 0 points, antimeridian not needed.

### MAP-3 · Web renderer with MapLibre · P0 · 3 h
- [x] `npm i maplibre-gl` (pin an exact version, not `^`).
- [x] CSS: first try `import 'maplibre-gl/dist/maplibre-gl.css';` at the top of `WinterMap.web.tsx`. If Metro complains, **Plan B**: add a pinned `<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@<EXACT_VERSION>/dist/maplibre-gl.css" />` in `src/app/+html.tsx` (create it if missing).
- [x] Load the library **lazily inside `useEffect`** (`await import('maplibre-gl')`), not at the top, so static export/SSR (which has no `window`) never crashes.
- [ ] Skeleton:
```tsx
// src/features/map/WinterMap.web.tsx
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import type { Map as MLMap } from 'maplibre-gl';
import type { WinterMapProps } from './WinterMap.types';
import { MAP_STYLE } from './mapConfig';

export function WinterMap(props: WinterMapProps) {
  const { center, zoom = 12, onMapPress, onStatus, testID } = props;
  const el = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | undefined;
    onStatus?.('loading');

    (async () => {
      try {
        const maplibregl = (await import('maplibre-gl')).default;
        if (cancelled || !el.current) return;

        const map = new maplibregl.Map({
          container: el.current,
          style: MAP_STYLE,                      // URL string or style object
          center: [center.lng, center.lat],      // MapLibre order is [lng, lat]
          zoom,
          attributionControl: { compact: true },
        });
        mapRef.current = map;

        map.on('load', () => { if (!cancelled) onStatus?.('ready'); });
        map.on('error', () => onStatus?.('error'));
        map.on('click', (e) => onMapPress?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }));

        // keep the canvas correct when the layout changes (tabs, sheets, window resize)
        ro = new ResizeObserver(() => map.resize());
        ro.observe(el.current);
      } catch {
        onStatus?.('error');                     // no WebGL, blocked, etc.
      }
    })();

    return () => {
      cancelled = true;
      ro?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []); // create ONCE; data updates happen in separate effects (MAP-4)

  return (
    <View style={{ flex: 1, minHeight: 240 }} testID={testID}>
      <div ref={el} style={{ position: 'absolute', inset: 0 }} />
    </View>
  );
}
```
- [x] React 18 StrictMode runs effects twice in dev: the `cancelled` flag and `map.remove()` cleanup above prevent two maps.
- [x] Make sure the parent has a real height (a `flex: 1` chain from the screen). A map in a `ScrollView` with no height renders as 0 px.
- [x] If `onStatus('error')`, the screen shows the fallback (MAP-9) instead of a blank box.

### MAP-4 · Web layers: markers, lines, grid, user, pin · P0 · 3 h
Run these in `useEffect`s that depend on the data and only after the map is `ready`:
- [x] **Markers** (≤ ~200): `new maplibregl.Marker({ element })` with a DOM element styled from theme tokens (rounded square, navy for shelter, blue for team, gray + lock for closed). Diff by `id` (add / move / remove); never recreate all markers on each render.
  - Icons inside DOM markers need **raw SVG strings**: extend `scripts/gen-icons.ts` (task A4) to also emit `assets/icons/solar/svgBodies.ts` (`name → svg markup`).
  - Selected marker: larger + red ring (the "location" use of red), `aria-label` from `label`, `role="button"`, keyboard focusable (`tabindex=0`, Enter selects).
  - Click → `onSelectMarker(id)`; stop propagation so it doesn't fire `onMapPress`.
- [x] **Clustering** via `clusterMarkers` on `zoomend` / `moveend`; click on a cluster → `map.easeTo` zoom in.
- [x] **Lines**: one GeoJSON source `lines` with two layers: `route` (solid, 2–3 px navy) and `estimate` (`'line-dasharray': [2, 2]`). Update with `source.setData(...)`.
- [x] **Demand grid**: GeoJSON `fill` layer; `fill-opacity` by `level` (e.g. 0.12 / 0.25 / 0.45 / 0.65), navy fill, no outlines.
- [x] **User location**: a point + the `circlePolygon` accuracy fill (blue, 15% opacity).
- [x] **Draggable pin**: `new Marker({ draggable: true })`; on `dragend` call `onPinMoved({lat, lng})`. Map click also moves it (location-confirm screen).
- [x] **Fit to content**: `map.fitBounds(boundsOf(points), { padding: 48, maxZoom: 15 })`.
- [x] **Move/zoom limits**: `minZoom` ~ 4, `maxZoom` ~ 18 to avoid empty tiles.

### MAP-5 · Native renderer (react-native-maps) · P0 · 3 h
- [ ] **Expo Go on Android**: `react-native-maps` normally works without a key. Test first on your phone with `npx expo start` and scan the QR. If it's blank, you need a dev build + key (next items).
- [ ] **Dev build / production**: create a Google Maps API key (Maps SDK for Android), restrict it to your package name + SHA-1, enable billing. Never commit the key.
  - `.env`: `GOOGLE_MAPS_ANDROID_API_KEY=...` (add a placeholder line to `.env.example`)
  - `app.config.ts`:
```ts
android: {
  package: 'com.crunchhack.winterlink',          // use your real package name
  config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY } },
},
```
  - Rebuild the dev build after changing this (`npx expo run:android`); a JS reload isn't enough.
- [ ] `WinterMap.native.tsx`:
```tsx
import MapView, { Circle, Marker, Polygon, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import type { WinterMapProps } from './WinterMap.types';
import { winterMapStyle } from './winterMapStyle';
import { clusterMarkers, boundsOf } from './geo';

export function WinterMap(p: WinterMapProps) {
  return (
    <MapView
      style={{ flex: 1 }}
      provider={PROVIDER_GOOGLE}
      customMapStyle={winterMapStyle}
      initialRegion={{ latitude: p.center.lat, longitude: p.center.lng,
                       latitudeDelta: 0.1, longitudeDelta: 0.1 }}
      toolbarEnabled={false}
      onPress={(e) => p.onMapPress?.({ lat: e.nativeEvent.coordinate.latitude,
                                       lng: e.nativeEvent.coordinate.longitude })}
      onMapReady={() => p.onStatus?.('ready')}
      testID={p.testID}
    >
      {/* markers (clustered), lines, cells, user dot + accuracy circle, draggable pin */}
    </MapView>
  );
}
```
- [ ] Markers: custom rounded views; use `tracksViewChanges` **true until the first layout, then false** (false too early can make the custom marker invisible). `anchor={{ x: 0.5, y: 0.5 }}`.
- [ ] Lines: `Polyline` with `strokeWidth={3}`; estimates use `lineDashPattern={[6, 4]}`. Verify dashes render on your Android version (this was in the D1 spike).
- [ ] Grid cells: `Polygon` per cell, `fillColor` navy with alpha by `level`, `strokeWidth={0}`. If more than ~300 cells lag, reduce the cell count or switch to MapLibre Native.
- [ ] User location: `Marker` dot + `Circle radius={accuracyMeters}`.
- [ ] Draggable pin: `Marker draggable` + `onDragEnd`.
- [ ] Fit: `mapRef.current?.fitToCoordinates(points, { edgePadding: {top:48,right:48,bottom:48,left:48} })`.
- [x] `winterMapStyle.ts`: Google JSON style matching the theme (soft gray land, **pale icy-blue water**, muted roads, no POI clutter), e.g.:
```ts
export const winterMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#eef2f6' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#4a5b70' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9ddf2' }] },
];
```

### MAP-6 · Tile source and keys for web · P0 · 1.5 h
Create `src/features/map/mapConfig.ts`:
```ts
import type { StyleSpecification } from 'maplibre-gl';

// Dev fallback: OpenStreetMap raster tiles in grayscale. Light dev use only.
const osmGray = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm',
             paint: { 'raster-saturation': -1, 'raster-contrast': -0.1 } }],
} as unknown as StyleSpecification;

export const MAP_STYLE: string | StyleSpecification =
  process.env.EXPO_PUBLIC_MAP_STYLE_URL || osmGray;

export const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 }; // example only: set to your demo area
```
Use `import type` so `maplibre-gl` isn't pulled in by native code (this file is imported by the web file only; keep it that way).

- [ ] **Recommended for the real demo, Amazon Location Service maps** (same account as routing). In the AWS console create an **API key** for Maps, restrict it to the read actions it needs (tiles, style, glyphs, sprites) and to your web origins (referrers), and set an expiry. Then in `.env`:
  `EXPO_PUBLIC_MAP_STYLE_URL=https://maps.geo.<region>.amazonaws.com/v2/styles/Monochrome/descriptor?key=<YOUR_API_KEY>`
  **Verify** in the AWS docs that the region you picked (Mumbai in the master plan) supports the v2 maps API and the exact URL format. This is the "verify service availability" item from D1.
- [ ] A restricted, referrer-limited map API key is meant to be in client code. A real AWS **secret key** never is (master plan rule).
- [ ] `EXPO_PUBLIC_*` values are baked in at build time: after editing `.env`, restart with `npx expo start --web -c`.
- [ ] Shresth (AWS owner) creates the key; add the variable name to `.env.example` and `README.md`.
- [ ] Attribution: keep MapLibre's attribution control visible on web, and the provider's attribution for Amazon/OSM. On native, Google shows its own.

### MAP-7 · Wire the map into every screen · P0 · 3 h
Replace placeholders with `<WinterMap ... />` using data props:

| Screen | Props to pass | Notes |
|---|---|---|
| Community Home (map/list toggle) | shelter markers, user location, `selectedId`, `onSelectMarker` opens the shelter sheet | List stays the default on small screens; toggle with the icon pair |
| Shelter map + sheet | same + `fitToContent` | Sheet overlays the map; check z-index on web |
| Location confirm | `draggablePin`, `userLocation` (+ accuracy circle), `onPinMoved`, `onMapPress` | Report mode: snap pin to a coarse cell |
| Coordinator map | shelters, teams, coarse request markers, plan `lines`, layer toggles | Linked selection with the queue |
| Responder map | pickup + destination markers, `lines` (solid if geometry, dashed if estimate) | Own route only |
| Lab | scenario markers, flows, optional `cells` | Updates only changed items on STEP |

- [x] Keep markers/lines **derived data memoized** (`useMemo`) so the map doesn't re-render all items on every state change.
- [x] Add `testID`s: `map-container`, and per marker where possible (web DOM markers get `data-testid`).
- [x] All map text (legend, buttons like "My location", errors, `aria-label`s) through `t()` with keys in both languages.

### MAP-8 · Styling to match Theme v2 · P1 · 1.5 h
- [x] Marker look on both platforms: rounded square 32 px, shelter = navy with white icon, closed = gray with lock, team = blue, selected = bigger with red ring, user = red dot + blue accuracy circle.
- [x] Lines: route = solid navy 3 px, estimate = dashed navy; legend component (`MapLegend`) translated.
- [x] Controls (zoom, locate me, layers) as the rounded `IconButton` cluster, not the library defaults. On web hide MapLibre's default nav control and use ours, or style it.

### MAP-9 · Errors and fallbacks · P0 · 1.5 h
Handled in one place so every screen behaves the same:
- [x] `onStatus('error')`, missing style URL, WebGL unsupported, tile 4xx/5xx, or load > 10 s → show a rounded `NoticeBanner` (translated, 1 line: `Map couldn't load` / `मानचित्र लोड नहीं हुआ`) with `Retry` and automatically switch the screen to the list view.
- [x] The old text "MAP UNAVAILABLE ON WEB" goes away; web should only see this for real failures.
- [x] No key/placeholder style: dev console message that says exactly which env variable is missing.

### MAP-10 · Testing · P0 · 2 h
- [x] Unit tests for `geo.ts` (MAP-2).
- [ ] Web manual: open Community Home in the browser → map visible with tiles, markers, selection opens the sheet, drag pin works, browser resize keeps map correct, language toggle changes legend text.
- [ ] Android manual (Expo Go, then dev build): same checklist + GPS dot, dashed estimate line, marker taps.
- [ ] Performance quick check with 100 and 500 synthetic markers on web and phone (D9): selection latency and pan smoothness; record numbers in `docs/perf/map-performance.md` (real numbers only).
- [x] Add a Maestro assertion that `map-container` exists on Community Home (Maestro can't inspect map internals).

### MAP-11 · Docs · P1 · 45 min
- [x] README: env variables (`EXPO_PUBLIC_MAP_STYLE_URL`, `GOOGLE_MAPS_ANDROID_API_KEY`), how to run web and Android, what each renderer is, attribution.
- [x] `.env.example` updated; ADR-001 updated; note "web map ≠ phone map, verify visuals on both".

**MAP done when:** Community Home shows a real map with shelter markers in the **browser** and on the **Android phone**, tapping a marker opens the shelter sheet on both, and nothing crashes if the tile server is unreachable.

---

## 4. QA checklist (run after all three tracks)

**Role screen**
- [ ] No "three role-based consoles" paragraph, English or Hindi.

**Hindi**
- [ ] Toggle to Hindi, walk every route on web and phone: no English except the allowlist (`Cognito`, `.env`, `EN`, `GPS`, `API`).
- [ ] `make i18n-check` passes and lint has zero `no-literal-string` errors.
- [ ] Browser tab title and `<html lang="hi">` change with the toggle.
- [ ] No clipped Devanagari at font scale 1.3 and 320 dp width.

**Map**
- [ ] Web: map renders, markers, selection sheet, draggable pin, resize-safe.
- [ ] Android: map renders in Expo Go (or dev build), same interactions, dashed estimate lines visible.
- [ ] Offline/blocked tiles → translated notice + list fallback, no red error screen.
- [ ] Legend, controls and errors translated; attribution visible.

**Always**
- [ ] `npx tsc --noEmit`, lint, tests, `make tokens`, `make i18n-check` all pass.
- [ ] Both `WinterMap` renderers import only their own library: `react-native-maps` only in `*.native.tsx`, `maplibre-gl` only in `*.web.tsx`.

---

## 5. Risks and fallbacks

| Risk | Fallback |
|---|---|
| `maplibre-gl` has bundling trouble in Metro (CSS, worker) | Plan B: load MapLibre from a pinned CDN `<script>`/`<link>` in `+html.tsx` and read `window.maplibregl`; or use Leaflet (`leaflet` + grayscale CSS filter) just for web |
| Google Maps blank on a dev build | Check API key, package name + SHA-1 restriction, billing, and rebuild; Expo Go on Android works without a key |
| Amazon Location not available in the chosen region/account yet | Use OSM raster for dev; MapTiler or similar keyed provider for the demo; revisit region (D1) |
| Hindi translation quality | Fluent reviewer for safety copy: disclaimer, consent, "not a rescue yet", "beds aren't held" |
| Time | Order: ROLE-1 → HI-2 → MAP-3/MAP-5 (basic markers) → rest of HI-3/4 → MAP-4/7 layers → MAP-8…11 polish |

**Cut order if behind:** MAP-8 styling polish → MAP-4 grid layer → HI-6 dev screens → ROLE-2 cleanups.
**Never cut:** ROLE-1, HI-2 and HI-3 for community/responder screens, MAP-3 + MAP-5 basic markers and selection, MAP-9 fallbacks, safety-critical Hindi review.