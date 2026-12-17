import type { Coordinates, LocationFix } from "./foreground";
import type { CreateRequestInput } from "../api/client";

export function prepareRequestLocation(
  source: CreateRequestInput["source"],
  location: LocationFix | Coordinates,
  consentAt?: string,
) {
  const coordinates = "coordinates" in location ? location.coordinates : location;
  const { lat, lng } = coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Choose a valid location.");
  }
  const coarseCoordinates = { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
  if (source !== "SELF" || !consentAt) return { coarseCoordinates };

  const capturedAt = "capturedAt" in location ? location.capturedAt : consentAt;
  if (
    !Number.isFinite(Date.parse(consentAt)) ||
    !Number.isFinite(Date.parse(capturedAt)) ||
    Date.parse(consentAt) < Date.parse(capturedAt)
  ) {
    throw new Error("Confirm the pickup location again.");
  }
  return {
    coarseCoordinates,
    pickup: {
      preciseCoordinates: coordinates,
      capturedAt,
      consentAt,
      ...("accuracyMeters" in location && location.accuracyMeters !== undefined
        ? { accuracyMeters: location.accuracyMeters }
        : {}),
    },
  };
}
