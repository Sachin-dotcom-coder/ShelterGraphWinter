import type {
  ClusterMapMarkerProps,
  PickupPinMarkerProps,
  RequestCoarseMarkerProps,
  ShelterMapMarkerProps,
  TeamMapMarkerProps,
  UserLocationOverlayProps,
} from "./MapMarkers.types";

export type {
  ClusterMapMarkerProps,
  PickupPinMarkerProps,
  RequestCoarseMarkerProps,
  ShelterMapMarkerProps,
  TeamMapMarkerProps,
  UserLocationOverlayProps,
};

// Web has no native map, so markers render nothing here (tasks.md §3.5).
export function ShelterMapMarker(_props: ShelterMapMarkerProps): null {
  return null;
}

export function ClusterMapMarker(_props: ClusterMapMarkerProps): null {
  return null;
}

export function TeamMapMarker(_props: TeamMapMarkerProps): null {
  return null;
}

export function RequestCoarseMarker(_props: RequestCoarseMarkerProps): null {
  return null;
}

export function PickupPinMarker(_props: PickupPinMarkerProps): null {
  return null;
}

export function UserLocationOverlay(_props: UserLocationOverlayProps): null {
  return null;
}
