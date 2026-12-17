import type { ReactElement } from "react";
import { Polyline } from "react-native-maps";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { color } from "@/theme/tokens";
import type { RouteLineKind, RouteLineProps } from "./RouteLine.types";

export type { RouteLineKind, RouteLineProps };

export function routeSourceToKind(routeSource?: string | null): RouteLineKind | null {
  if (routeSource === "amazon_location") return "route";
  if (routeSource === "distance_fallback" || routeSource === "synthetic_fixture") return "estimate";
  return null;
}

export function RouteLine({ coordinates, kind }: RouteLineProps): ReactElement | null {
  if (!kind || coordinates.length < 2) return null;

  const mapped = coordinates.map((pt) => ({ latitude: pt.lat, longitude: pt.lng }));

  return (
    <Polyline
      coordinates={mapped}
      strokeColor={color.onSurface}
      strokeWidth={2}
      lineDashPattern={kind === "estimate" ? [6, 4] : undefined}
    />
  );
}

export function RouteUnavailableNotice(): ReactElement {
  return <NoticeBanner variant="info" message="ROUTE UNAVAILABLE · NO PATH DRAWN" />;
}
