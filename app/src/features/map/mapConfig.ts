import type { StyleSpecification } from "maplibre-gl";
import type { WinterIconName } from "@/components/ui/Icon";
import { color } from "@/theme/tokens";
import type { MapMarkerItem } from "./WinterMap.types";

export const CELL_FILL_BY_LEVEL: Record<0 | 1 | 2 | 3, string> = {
  0: "rgba(199, 111, 74, 0.14)",
  1: "rgba(199, 111, 74, 0.28)",
  2: "rgba(199, 111, 74, 0.45)",
  3: "rgba(199, 111, 74, 0.62)",
};

export function iconForKind(marker: MapMarkerItem): WinterIconName {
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

const OSM_WARM_PAPER_STYLE: StyleSpecification = {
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
      id: "warm-paper-base",
      type: "background",
      paint: {
        "background-color": color.mapLand,
      },
    },
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: {
        "raster-saturation": -0.65,
        "raster-brightness-min": 0.08,
        "raster-contrast": -0.14,
        "raster-opacity": 0.88,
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
    "[WinterMap] EXPO_PUBLIC_MAP_STYLE_URL is not configured; using warm-paper OSM dev tiles.",
  );
}

export const MAP_STYLE: string | StyleSpecification =
  envStyleUrl && !envStyleUrl.includes("REPLACE_ME") ? envStyleUrl : OSM_WARM_PAPER_STYLE;

export const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 } as const;
