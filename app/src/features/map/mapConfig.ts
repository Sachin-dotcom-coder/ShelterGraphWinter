import type { StyleSpecification } from "maplibre-gl";
import type { SolarIconName } from "../../../assets/icons/solar";
import type { MapMarkerItem } from "./WinterMap.types";

export const CELL_FILL_BY_LEVEL: Record<0 | 1 | 2 | 3, string> = {
  0: "rgba(11, 42, 74, 0.12)",
  1: "rgba(11, 42, 74, 0.25)",
  2: "rgba(11, 42, 74, 0.45)",
  3: "rgba(11, 42, 74, 0.65)",
};

export function iconForKind(marker: MapMarkerItem): SolarIconName {
  if (marker.closed) return "lock-keyhole";
  switch (marker.kind) {
    case "shelter":
      return "home-2";
    case "team":
      return "bus";
    case "destination":
      return "flag";
    case "pickup":
    case "request":
    default:
      return "map-point";
  }
}

const OSM_GRAY_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: {
        "raster-saturation": -1,
        "raster-contrast": -0.1,
      },
    },
  ],
};

const envStyleUrl = process.env.EXPO_PUBLIC_MAP_STYLE_URL?.trim();

if (
  typeof __DEV__ !== "undefined" &&
  __DEV__ &&
  (!envStyleUrl || envStyleUrl.includes("REPLACE_ME"))
) {
  console.info(
    "[WinterMap] EXPO_PUBLIC_MAP_STYLE_URL is not configured; using OSM grayscale dev tiles.",
  );
}

export const MAP_STYLE: string | StyleSpecification =
  envStyleUrl && !envStyleUrl.includes("REPLACE_ME") ? envStyleUrl : OSM_GRAY_STYLE;

export const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 } as const;
