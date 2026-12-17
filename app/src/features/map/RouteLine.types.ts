import type { LatLng } from "@/lib/geo";

export type RouteLineKind = "route" | "estimate";

export interface RouteLineProps {
  coordinates: readonly LatLng[];
  kind: RouteLineKind | null;
}
