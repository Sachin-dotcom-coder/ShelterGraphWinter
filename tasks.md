# FIX: `codegenNativeComponent is not a function` (react-native-maps on web)

**Project:** WinterLink (`ShelterGraphWinter/app`) · **Expo SDK 58** · **Where it shows up:** `npx expo start --web`
**Status of your setup:** Node and `app.config.ts` are fixed. This is the *next* error, and it is a code-structure problem, not an install problem.

---

## 1. The error, in plain language

```
Uncaught Error
(0, _reactNativeWebDistIndex.codegenNativeComponent) is not a function
node_modules/react-native-maps/src/specs/NativeComponentGooglePolygon.ts (102:38)
```

**What it means:** `react-native-maps` is a library that only works on Android and iOS. It talks to the phone's native map code. When you open the app in the **browser**, Expo uses `react-native-web`, which does not have that native-code bridge (`codegenNativeComponent`). The moment the browser *loads* a file that imports `react-native-maps`, it crashes.

### How your stack trace proves it
Read the call stack from the bottom up. This is the chain that loaded the map library:

```
src/app/community/index.tsx:1                   ← the Community route
  → src/features/community/SheltersHomeScreen.tsx:28   ← the screen imports MapMarkers
    → src/features/map/MapMarkers.tsx:3                 ← THIS FILE imports react-native-maps
      → node_modules/react-native-maps/src/index.ts
        → MapMarker.tsx → decorateMapComponent.ts
          → specs/NativeComponentGooglePolygon.ts:102   ← CRASH
```

The culprit is line 3 of `src/features/map/MapMarkers.tsx` (an `import ... from 'react-native-maps'`).

### Why you cannot just "hide" the map on web
Wrapping the map in `Platform.OS === 'web' ? null : <MapView />` does **not** help. A normal `import` at the top of a file runs the moment the file is loaded, even if the component is never rendered. The only fix is that **web must never load a file that imports `react-native-maps`**.

> This crash only affects the browser. On a real Android phone or emulator this import works fine. Web is for checking layout and design quickly; the real map is checked on a device (as planned in D1 of TASK.md).

---

## 2. The fix (two layers)

| Layer | What | Why |
|---|---|---|
| **A. Platform files (the real fix)** | Put every `react-native-maps` import inside `*.native.tsx` files and give web a plain fallback file | Metro automatically loads `.native.tsx` on Android/iOS and the plain `.tsx` on web |
| **B. Metro shim (safety net)** | Tell Metro: on web, replace `react-native-maps` with a stub | If someone later forgets and imports it in a normal file, web still doesn't crash |
| **C. Lint rule (prevention)** | Forbid importing `react-native-maps` outside `*.native.tsx` | Mistakes get caught in the editor, not in the browser |

Do A first. B and C make it permanent.

---

## 3. Layer A — Platform-specific files

### 3.1 How Metro picks files
When code does `import { MapMarkers } from './MapMarkers'`, Metro looks for the first match in this order:

| Running on | Order Metro tries |
|---|---|
| Android | `MapMarkers.android.tsx` → `MapMarkers.native.tsx` → `MapMarkers.tsx` |
| iOS | `MapMarkers.ios.tsx` → `MapMarkers.native.tsx` → `MapMarkers.tsx` |
| Web | `MapMarkers.web.tsx` → `MapMarkers.tsx` |

So the pattern is:
- `X.native.tsx` → real code that uses `react-native-maps` (phone only)
- `X.tsx` → web/fallback version with **no** `react-native-maps` import (it is also the file TypeScript checks)

> Keep these files in `src/features/map/`, **not** in `src/app/`. Everything inside `src/app/` becomes a route in Expo Router.

### 3.2 Step 1: Find every place that imports the map library
In the `app` folder run:
```bash
findstr /s /n /i "react-native-maps" src\*.ts src\*.tsx
```
Write down every file listed. From your trace, expect at least:
- `src/features/map/MapMarkers.tsx` (line 3)
- probably `src/features/map/WinterMap.tsx` or similar (the `MapView` wrapper)
- any file that draws `Polyline`, `Polygon`, `Circle`

Rule: **every file in that list must end in `.native.tsx`**, except files that only use `import type` (see 3.6).

### 3.3 Step 2: Create a shared types file
Both versions must accept the same props, so the rest of the app doesn't care which one it gets.

`src/features/map/MapMarkers.types.ts`
```ts
// Adjust to match your real props. Copy them from the current MapMarkers.tsx.
export type MapMarkerItem = {
  id: string;
  lat: number;
  lng: number;
  kind: 'shelter' | 'team' | 'request' | 'pickup' | 'destination';
  selected?: boolean;
  closed?: boolean;
  label?: string;
};

export type MapMarkersProps = {
  items: MapMarkerItem[];
  onPressItem?: (id: string) => void;
};
```

### 3.4 Step 3: Move the real code to `.native.tsx`
1. **Rename** (do not copy) `src/features/map/MapMarkers.tsx` → `src/features/map/MapMarkers.native.tsx`.
   In VS Code: right-click the file → Rename. Or in terminal:
   ```bash
   cd src\features\map
   ren MapMarkers.tsx MapMarkers.native.tsx
   ```
2. In that file, import the props type from the shared file:
   ```tsx
   import { Marker } from 'react-native-maps';
   import type { MapMarkersProps } from './MapMarkers.types';

   export function MapMarkers({ items, onPressItem }: MapMarkersProps) {
     return (
       <>
         {items.map((m) => (
           <Marker
             key={m.id}
             coordinate={{ latitude: m.lat, longitude: m.lng }}
             onPress={() => onPressItem?.(m.id)}
             tracksViewChanges={false}
           >
             {/* your square marker view from design.md goes here */}
           </Marker>
         ))}
       </>
     );
   }
   ```

### 3.5 Step 4: Create the web/fallback file
New file `src/features/map/MapMarkers.tsx`. It must **not** import `react-native-maps`:
```tsx
import type { MapMarkersProps } from './MapMarkers.types';

// Web has no native map, so markers render nothing here.
// The map container itself (WinterMap) shows the "map unavailable" message.
export function MapMarkers(_props: MapMarkersProps) {
  return null;
}
```

### 3.6 Step 5: Do the same for the map container
Repeat for the file that renders `MapView` (often `WinterMap.tsx`, `ShelterMap.tsx` or inside the Home screen).

`src/features/map/WinterMap.types.ts`
```ts
import type { ReactNode } from 'react';

export type WinterMapProps = {
  initialRegion: { lat: number; lng: number; latDelta: number; lngDelta: number };
  children?: ReactNode;
  onMapPress?: () => void;
};
```

`src/features/map/WinterMap.native.tsx` (the real map)
```tsx
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import type { WinterMapProps } from './WinterMap.types';

export function WinterMap({ initialRegion, children, onMapPress }: WinterMapProps) {
  return (
    <MapView
      style={{ flex: 1 }}
      provider={PROVIDER_GOOGLE}
      initialRegion={{
        latitude: initialRegion.lat,
        longitude: initialRegion.lng,
        latitudeDelta: initialRegion.latDelta,
        longitudeDelta: initialRegion.lngDelta,
      }}
      onPress={onMapPress}
    >
      {children}
    </MapView>
  );
}
```

`src/features/map/WinterMap.tsx` (web fallback: a clear message, matching the design.md rule "MAP UNAVAILABLE · USE LIST")
```tsx
import { Text, View } from 'react-native';
import type { WinterMapProps } from './WinterMap.types';

export function WinterMap(_props: WinterMapProps) {
  return (
    <View
      style={{
        flex: 1,
        minHeight: 200,
        backgroundColor: '#E5E5E5',          // surface-muted
        borderWidth: 1,
        borderColor: '#000000',              // border
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      accessibilityRole="alert"
    >
      <Text style={{ fontWeight: '700', letterSpacing: 1, fontSize: 10 }}>
        MAP UNAVAILABLE ON WEB · USE LIST
      </Text>
    </View>
  );
}
```
> Replace the inline styles with your design-system pieces (`NoticeBanner`, `EmptyState`, theme tokens) as soon as they exist. The inline version is only so the fix works today.

### 3.7 Step 6: Type-only imports are safe
If any other file uses only *types* from the library, write it as `import type` so it is erased at build time:
```ts
import type { Region } from 'react-native-maps';   // OK anywhere (erased)
import { Region } from 'react-native-maps';        // NOT OK outside .native.tsx
```

### 3.8 Step 7: Check the callers
`SheltersHomeScreen.tsx` (line 28) imports `MapMarkers`. Leave that import as it is:
```ts
import { MapMarkers } from '../map/MapMarkers';
```
Metro picks the right file per platform. If the screen imports `MapView`, `Marker` etc. **directly** from `react-native-maps`, move that part into `WinterMap.native.tsx` / `MapMarkers.native.tsx` and use the wrappers instead.

If you have a barrel file like `src/features/map/index.ts` that re-exports things, make sure it re-exports from the **base names** (`./MapMarkers`, `./WinterMap`), not from the `.native` files.

---

## 4. Layer B — Metro safety net (stub on web)

Even after Layer A, one stray import in a future file would crash web again. This makes that harmless.

### 4.1 Create the stub
`src/shims/react-native-maps.web.js`
```js
// Web stub: react-native-maps is native-only. Everything renders nothing.
const Noop = () => null;

module.exports = {
  __esModule: true,
  default: Noop,          // MapView
  MapView: Noop,
  Marker: Noop,
  Callout: Noop,
  Polyline: Noop,
  Polygon: Noop,
  Circle: Noop,
  Overlay: Noop,
  Heatmap: Noop,
  PROVIDER_GOOGLE: 'google',
  PROVIDER_DEFAULT: null,
};
```

### 4.2 Edit (or create) `metro.config.js` in the `app` folder
```js
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // On web, never load the real react-native-maps.
  if (platform === 'web' && moduleName === 'react-native-maps') {
    return {
      type: 'sourceFile',
      filePath: path.resolve(__dirname, 'src/shims/react-native-maps.web.js'),
    };
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
```
If `metro.config.js` already exists, **keep what it has** and add only the `resolveRequest` part before `module.exports`.

> Layer B only affects **web**. Android and iOS still use the real library.

---

## 5. Layer C — Lint rule so it can't come back

Using typescript-eslint (ESLint 9 flat config, `eslint.config.js`), add an entry:
```js
{
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/**/*.native.{ts,tsx}'],
  rules: {
    '@typescript-eslint/no-restricted-imports': ['error', {
      paths: [{
        name: 'react-native-maps',
        allowTypeImports: true,
        message: 'react-native-maps is native-only. Import it only in *.native.tsx files (see FIX_react-native-maps-web.md).',
      }],
    }],
  },
},
```
Now `npm run lint` fails if anyone imports the map library in a normal file.

---

## 6. Run and verify

```bash
cd C:\Users\visha\OneDrive\Desktop\WinterHack_Amazon\ShelterGraphWinter\app
npx tsc --noEmit
npx expo start --web -c
```
- `-c` clears Metro's cache. **Do not skip it**, because Metro remembers the old file resolution.
- Open `http://localhost:8081`. Press **F12** → phone icon → 360×800.

### Expected result
- The Community home loads with **no red error screen**.
- Where the map would be, you see **MAP UNAVAILABLE ON WEB · USE LIST**.
- The shelter list, hero number, buttons and tabs all render and you can click through the flow.

### Then confirm the phone side still works
```bash
npx expo start --android
```
On a device or emulator, the real map should still load (this needs your Android Google Maps key setup from task D1).

---

## 7. If it still crashes

| Symptom | Likely cause | Fix |
|---|---|---|
| Same error, same file path | Some file still imports `react-native-maps` normally | Re-run the `findstr` command from 3.2, and rename or move every hit |
| Error changed to "Unable to resolve module ./MapMarkers" | You renamed the file but didn't create the fallback `MapMarkers.tsx` | Create it (section 3.5) |
| TypeScript says `Cannot find module './MapMarkers'` | Only a `.native.tsx` exists | Add the base `MapMarkers.tsx` (TS only sees that one) |
| Red screen mentions a different native library | Same problem, different library | See the table in section 8 |
| Old behavior after edits | Metro cache | Stop the server, run `npx expo start --web -c` |
| `metro.config.js` change has no effect | Server wasn't restarted | Restart with `-c` |

When reporting a new error, paste the **first error line** and the first `src/...` line in the call stack. The first `src/` line points at the file to fix.

---

## 8. Heads-up: other libraries in our plan that behave differently on web

The same kind of crash can happen with any native-only library. For web checking, use this guide:

| Library (from TASK.md) | Works on web? | What to do |
|---|---|---|
| `react-native-maps` | No | `.native.tsx` + fallback (this guide) |
| `@maplibre/maplibre-react-native` | No | Same pattern (`.native.tsx`); optional `maplibre-gl` for web later |
| `expo-secure-store` | No | Guard with `Platform.OS === 'web'`, fall back to `localStorage` for dev only |
| `expo-sqlite` (offline queue, P2) | Experimental | Skip offline features on web |
| `expo-screen-capture` | Limited | Only call it when `Platform.OS !== 'web'`; never put it in `plugins` |
| `expo-location` | Yes (browser geolocation, works on localhost/https) | Fine |
| `react-native-svg`, `@shopify/flash-list`, `zustand`, `@tanstack/react-query` | Yes | Fine |

General rule for the team: **if a library has "native" in its description, put its imports in `*.native.tsx` files.**

---

## 9. Checklist

- [x] `findstr` run; list of files importing `react-native-maps` written down
- [x] Each of those files renamed to `*.native.tsx`
- [x] Shared `*.types.ts` files created for each moved component
- [x] Web/fallback versions created (`MapMarkers.tsx`, `WinterMap.tsx`, `RouteLine.tsx`, `GridLayer.tsx`) with **no** `react-native-maps` import
- [x] `src/shims/react-native-maps.web.js` created
- [x] `metro.config.js` updated with `resolveRequest`
- [x] ESLint restriction added
- [x] `npx tsc --noEmit` passes
- [~] `npx expo start --web -c` loads Community home without a red screen (`npx expo export --platform web --clear` bundled cleanly across all 26 web bundles; run `npx expo start --web -c` interactively to inspect in browser)
- [ ] Android run still shows the real map
- [ ] Changes committed (`fix: isolate react-native-maps to native-only files`) and teammates told

**Done when:** the browser shows the Community home with the "MAP UNAVAILABLE ON WEB" notice, and the Android build still shows the real map.