import { useEffect, useState } from "react";
import type { LatLng } from "@/lib/geo";

/**
 * Simulated vehicle movement along a route polyline (G6, allowed animation exception).
 * Never used to compute real ETAs.
 */
export function useSimulatedVehicle(
  route: readonly LatLng[],
  enabled: boolean,
  intervalMs = 1500,
): LatLng | null {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!enabled || route.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % route.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [enabled, route.length, intervalMs]);

  if (route.length === 0) return null;
  const safeIndex = index % route.length;
  return route[safeIndex] ?? route[0] ?? null;
}
