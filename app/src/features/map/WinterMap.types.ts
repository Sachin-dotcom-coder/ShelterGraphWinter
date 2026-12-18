import type { StyleProp, ViewStyle } from "react-native";

export type LatLng = { lat: number; lng: number };

export type MapMarkerKind = "shelter" | "team" | "request" | "pickup" | "destination";

export type MapMarkerItem = LatLng & {
  id: string;
  kind: MapMarkerKind;
  closed?: boolean;
  label?: string;
  count?: number;
};

export type MapLineItem = {
  id: string;
  kind: "route" | "estimate";
  points: LatLng[];
};

export type MapCellItem = {
  id: string;
  sw: LatLng;
  ne: LatLng;
  level: 0 | 1 | 2 | 3;
};

export type WinterMapStatus = "loading" | "ready" | "error";

export type WinterMapProps = {
  center: LatLng;
  zoom?: number;
  markers?: MapMarkerItem[];
  lines?: MapLineItem[];
  cells?: MapCellItem[];
  userLocation?: (LatLng & { accuracyMeters?: number }) | null;
  selectedId?: string | null;
  draggablePin?: LatLng | null;
  fitToContent?: boolean;
  showControls?: boolean;
  attribution?: string;
  onSelectMarker?: (id: string) => void;
  onMapPress?: (p: LatLng) => void;
  onPinMoved?: (p: LatLng) => void;
  onLocateMe?: () => void;
  onRecenter?: () => void;
  onToggleLegend?: () => void;
  onFallbackToList?: () => void;
  onStatus?: (s: WinterMapStatus) => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};
