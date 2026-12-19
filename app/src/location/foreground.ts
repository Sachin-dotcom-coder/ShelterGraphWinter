import * as Location from "expo-location";
import { logWarn } from "@/lib/logger";

export type Coordinates = { lat: number; lng: number };
export type LocationFix = {
  coordinates: Coordinates;
  capturedAt: string;
  accuracyMeters?: number;
};
export type LocationResult =
  | { status: "available"; fix: LocationFix }
  | { status: "denied" | "disabled" | "timeout" | "unavailable" };

export async function getForegroundFix(timeoutMs = 10000): Promise<LocationResult> {
  let cancelTimeout: (() => void) | undefined;
  try {
    let permission: { granted?: boolean } | undefined;
    try {
      if (typeof Location.getForegroundPermissionsAsync === "function") {
        permission = await Location.getForegroundPermissionsAsync();
      }
    } catch {
      permission = undefined;
    }
    if (!permission?.granted) {
      permission = await Location.requestForegroundPermissionsAsync();
    }
    if (!permission?.granted) return { status: "denied" };
    if (!(await Location.hasServicesEnabledAsync())) return { status: "disabled" };
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<undefined>((resolve) => {
        const timer = setTimeout(resolve, timeoutMs);
        cancelTimeout = () => clearTimeout(timer);
      }),
    ]);
    if (!position) return { status: "timeout" };
    const { latitude: lat, longitude: lng, accuracy } = position.coords;
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return { status: "unavailable" };
    }
    return {
      status: "available",
      fix: {
        coordinates: { lat, lng },
        capturedAt: new Date(position.timestamp).toISOString(),
        ...(accuracy !== null ? { accuracyMeters: accuracy } : {}),
      },
    };
  } catch (err) {
    logWarn("location", err);
    return { status: "unavailable" };
  } finally {
    cancelTimeout?.();
  }
}
