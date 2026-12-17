import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { MapRegion } from "@/config/environment";
import type { LatLng } from "@/lib/geo";

export interface WinterMapProps {
  region: MapRegion;
  onRegionChange?: (next: MapRegion) => void;
  onPressEmpty?: (coordinate: LatLng) => void;
  onFallbackToList?: () => void;
  onLocateMe?: () => void;
  onRecenter?: () => void;
  onToggleLegend?: () => void;
  showControls?: boolean;
  onMapInteractionChange?: (interacting: boolean) => void;
  attribution?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
