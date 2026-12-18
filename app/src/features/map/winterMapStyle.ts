import type { MapStyleElement } from "react-native-maps";

/**
 * Theme v2 Google Map JSON style:
 * Soft cool-gray land, pale icy-blue water, muted roads, zero POI/transit clutter.
 */
export const winterMapStyle: MapStyleElement[] = [
  { elementType: "geometry", stylers: [{ color: "#eef2f6" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4a5b70" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f3f7fb" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#dde5ee" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#c4d1df" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9ddf2" }] },
];
