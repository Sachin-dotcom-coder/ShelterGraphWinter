import type { LatLng } from "@/lib/geo";

export interface ShelterMapMarkerProps {
  id: string;
  coordinate: LatLng;
  selected?: boolean;
  closed?: boolean;
  onPress?: () => void;
  testID?: string;
}

export interface ClusterMapMarkerProps {
  id: string;
  coordinate: LatLng;
  count: number;
  onPress?: () => void;
}

export interface TeamMapMarkerProps {
  id: string;
  coordinate: LatLng;
  selected?: boolean;
  onPress?: () => void;
}

export interface RequestCoarseMarkerProps {
  id: string;
  coordinate: LatLng;
  selected?: boolean;
  onPress?: () => void;
}

export interface PickupPinMarkerProps {
  coordinate: LatLng;
  draggable?: boolean;
  onDragEnd?: (next: LatLng) => void;
}

export interface UserLocationOverlayProps {
  coordinate: LatLng;
  accuracyMeters?: number;
}
