import { color } from "@/theme/tokens";

export type MapStyleElement = Record<string, unknown>;

/**
 * Warm Paper Street Map Style tokens (Design v3).
 */
export const WINTERLINK_GRAYSCALE_MAP_STYLE: MapStyleElement[] = [
  { elementType: "geometry", stylers: [{ color: color.mapLand }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: color.mapLabel }] },
  { elementType: "labels.text.stroke", stylers: [{ color: color.mapLabelHalo }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  {
    featureType: "landscape.man_made",
    elementType: "geometry",
    stylers: [{ color: color.mapBuilding }],
  },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ visibility: "on" }, { color: color.mapPark }],
  },
  { featureType: "road", elementType: "geometry.fill", stylers: [{ color: color.mapRoad }] },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: color.mapRoadCasing }],
  },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: color.mapWater }] },
];
