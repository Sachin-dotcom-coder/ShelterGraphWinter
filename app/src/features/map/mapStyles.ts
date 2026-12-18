import type { MapStyleElement } from "react-native-maps";

/**
 * Soft Winter-Blue Map Style (Theme v2 / THEME-7):
 * Cool light gray land with pale icy-blue water and muted roads so navy/red/blue markers pop clearly.
 */
export const WINTERLINK_GRAYSCALE_MAP_STYLE: MapStyleElement[] = [
  {
    elementType: "geometry",
    stylers: [{ color: "#eef3f8" }],
  },
  {
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#4a5b70" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#f3f7fb" }],
  },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#dde5ee" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#cfd9e4" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#bdcad9" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#d8ecfa" }],
  },
];
