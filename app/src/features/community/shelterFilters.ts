import type { PublicShelter } from "@/api/client";
import { estimateTravelMinutes, haversineKm, type LatLng } from "@/lib/geo";

export type FilterKey = "FAMILY" | "ACCESSIBLE";
export type SortKey = "NEAREST" | "FASTEST";

export function filterAndSortShelters(
  shelters: readonly PublicShelter[],
  filters: readonly FilterKey[],
  sortBy: SortKey,
  userLocation: LatLng | null,
) {
  const filtered = shelters.filter((s) => {
    if (filters.includes("FAMILY") && !s.suitability.includes("family")) return false;
    if (
      filters.includes("ACCESSIBLE") &&
      !s.suitability.includes("elderly") &&
      !s.suitability.includes("medical")
    ) {
      return false;
    }
    return true;
  });

  const enriched = filtered.map((shelter) => {
    const distanceKm = userLocation ? haversineKm(userLocation, shelter.coordinates) : null;
    const etaMin = distanceKm !== null ? estimateTravelMinutes(distanceKm) : null;
    return { shelter, distanceKm, etaMin };
  });

  enriched.sort((a, b) => {
    const aClosed = a.shelter.status === "CLOSED";
    const bClosed = b.shelter.status === "CLOSED";
    if (aClosed !== bClosed) return aClosed ? 1 : -1;

    if (a.distanceKm !== null && b.distanceKm !== null) {
      return sortBy === "FASTEST"
        ? (a.etaMin ?? 999) - (b.etaMin ?? 999)
        : a.distanceKm - b.distanceKm;
    }
    return a.shelter.name.localeCompare(b.shelter.name);
  });

  return enriched;
}
