# Android Development Setup (Physical Device & Emulator)

## Prerequisites
- Node.js 22+ (`npm ci` in `app/`)
- Android Studio with Android SDK Platform 35, Platform-Tools (`adb`), and USB Debugging enabled on a physical Android phone
- Optional: EAS CLI (`npx eas-cli`) for cloud development builds

## Local Development Build Steps
1. Install dependencies:
   ```bash
   cd app
   npm ci
   ```
2. Configure environment variables (`app/.env.local`, git-ignored):
   ```env
   EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
   EXPO_PUBLIC_USE_MOCKS=true
   EXPO_PUBLIC_MAP_PROVIDER=google
   EXPO_PUBLIC_DEFAULT_REGION=28.6448,77.2167,0.08,0.08
   ```
   On a physical phone over Wi-Fi, replace `10.0.2.2` with your machine's LAN IP or use `adb reverse tcp:8000 tcp:8000` and `adb reverse tcp:8081 tcp:8081`.
3. Generate design tokens & Solar icons (if `design.md` changed):
   ```bash
   make tokens
   ```
4. Build and install the Expo dev client on the connected Android device:
   ```bash
   adb devices
   cd app
   npx expo run:android --device
   ```
5. Alternatively, install an EAS `development` profile APK:
   ```bash
   cd app
   npx eas build --profile development --platform android
   ```
6. Verify hot reload, deep link scheme (`sheltergraph://dev/scenario?name=stale-plan` or `winterlink://dev/scenario?name=stale-plan`), Android hardware back behavior, and edge-to-edge gesture navigation insets.
