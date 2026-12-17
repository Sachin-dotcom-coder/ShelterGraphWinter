import type { ReactElement } from "react";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import type { RouteLineKind, RouteLineProps } from "./RouteLine.types";

export type { RouteLineKind, RouteLineProps };

export function routeSourceToKind(routeSource?: string | null): RouteLineKind | null {
  if (routeSource === "amazon_location") return "route";
  if (routeSource === "distance_fallback" || routeSource === "synthetic_fixture") return "estimate";
  return null;
}

// Web has no native map Polyline, so RouteLine renders nothing here.
export function RouteLine(_props: RouteLineProps): null {
  return null;
}

export function RouteUnavailableNotice(): ReactElement {
  return <NoticeBanner variant="info" message="ROUTE UNAVAILABLE · NO PATH DRAWN" />;
}
