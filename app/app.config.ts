import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "WinterLink",
  slug: "sheltergraph",
  scheme: "sheltergraph",
  version: "0.1.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.crunchhack.sheltergraph",
  },
  android: {
    package: "com.crunchhack.sheltergraph",
    blockedPermissions: [
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.FOREGROUND_SERVICE_LOCATION",
    ],
    adaptiveIcon: {
      backgroundColor: "#F3F7FB",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY || process.env.ANDROID_GOOGLE_MAPS_API_KEY
      ? {
          config: {
            googleMaps: {
              apiKey:
                process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? process.env.ANDROID_GOOGLE_MAPS_API_KEY,
            },
          },
        }
      : {}),
  },
  web: {
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-web-browser",
    "expo-secure-store",
    "expo-font",
    "expo-splash-screen",
    "expo-localization",
  ],
  extra: {
    nativeMapsConfigured: Boolean(process.env.ANDROID_GOOGLE_MAPS_API_KEY),
    useMocks: process.env.EXPO_PUBLIC_USE_MOCKS ?? "true",
    mapProvider: process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "google",
    defaultRegion: process.env.EXPO_PUBLIC_DEFAULT_REGION ?? "28.6448,77.2167,0.08,0.08",
  },
});
