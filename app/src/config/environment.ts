export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

function parseRegion(raw?: string): MapRegion {
  const fallback: MapRegion = {
    latitude: 28.6448,
    longitude: 77.2167,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };
  if (!raw) return fallback;
  const parts = raw.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return fallback;
  }
  return {
    latitude: parts[0]!,
    longitude: parts[1]!,
    latitudeDelta: parts[2]!,
    longitudeDelta: parts[3]!,
  };
}

export const environment = {
  apiUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? process.env.EXPO_PUBLIC_API_URL,
  useMocks: (process.env.EXPO_PUBLIC_USE_MOCKS ?? "true") !== "false",
  mapProvider: (process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "google") as "google" | "maplibre",
  defaultRegion: parseRegion(process.env.EXPO_PUBLIC_DEFAULT_REGION),
  cognitoUrl: process.env.EXPO_PUBLIC_COGNITO_AUTH_URL,
  cognitoClientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
  callback: "sheltergraph://auth/callback",
  logout: "sheltergraph://auth/logout",
};
