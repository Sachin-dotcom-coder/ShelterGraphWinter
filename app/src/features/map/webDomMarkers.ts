import type { GeoJSONSource, Map as MLMap, Marker as MLMarker } from "maplibre-gl";
import { color, radius, space } from "@/theme/tokens";
import type { SolarIconName } from "../../../assets/icons/solar";
import { SOLAR_SVG_BODIES } from "../../../assets/icons/solar/svgBodies";
import { cellsToGeoJson, linesToGeoJson } from "./geo";
import { iconForKind } from "./mapConfig";
import type { LatLng, MapCellItem, MapLineItem, MapMarkerItem } from "./WinterMap.types";

export const CELLS_SOURCE_ID = "wg-cells";
export const USER_ACC_SOURCE_ID = "wg-user-acc";
export const LINES_SOURCE_ID = "wg-lines";

function backgroundForKind(marker: MapMarkerItem): string {
  if (marker.closed) return color.borderStrong;
  switch (marker.kind) {
    case "team":
      return color.blue;
    case "pickup":
      return color.primary;
    case "shelter":
    case "destination":
    case "request":
    default:
      return color.navy;
  }
}

export function createMarkerSvgHtml(
  name: SolarIconName,
  strokeColor: string,
  size: number,
): string {
  const entry = SOLAR_SVG_BODIES[name];
  const body = entry?.linear ?? "";
  const viewBox = entry?.viewBox ?? "0 0 24 24";
  return `<svg width="${size}" height="${size}" viewBox="${viewBox}" fill="none" style="color:${strokeColor};display:block;pointer-events:none;">${body}</svg>`;
}

export function styleDomMarker(el: HTMLDivElement, marker: MapMarkerItem, selected: boolean): void {
  const size = selected ? 38 : 32;
  const bg = backgroundForKind(marker);
  const fg = marker.closed ? color.surface : color.onNavy;
  const ring = selected ? `0 0 0 3px ${color.primary}` : "none";

  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = `${radius.md}px`;
  el.style.backgroundColor = bg;
  el.style.border = `2px solid ${color.surface}`;
  el.style.outline = selected ? `3px solid ${color.primary}` : "none";
  el.style.outlineOffset = "1px";
  el.style.boxShadow = ring;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "pointer";
  el.style.boxSizing = "border-box";
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("aria-label", marker.label ?? marker.id);
  el.setAttribute("data-testid", `map-marker-${marker.id}`);
  el.innerHTML = createMarkerSvgHtml(iconForKind(marker), fg, selected ? 20 : 18);
}

export function bindActivateEvents(el: HTMLDivElement, handler: () => void): void {
  const onActivate = (ev: Event) => {
    ev.stopPropagation();
    handler();
  };
  el.addEventListener("click", onActivate);
  el.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      onActivate(ev);
    }
  });
}

export function createClusterElement(count: number): HTMLDivElement {
  const el = document.createElement("div");
  el.style.minWidth = "34px";
  el.style.height = "34px";
  el.style.paddingLeft = `${space.xs}px`;
  el.style.paddingRight = `${space.xs}px`;
  el.style.borderRadius = `${radius.md}px`;
  el.style.backgroundColor = color.navy;
  el.style.color = color.onNavy;
  el.style.border = `2px solid ${color.surface}`;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "pointer";
  el.style.fontWeight = "700";
  el.style.fontSize = "13px";
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("data-testid", `map-cluster-${count}`);
  el.textContent = String(count);
  return el;
}

export function createUserDotElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "14px";
  el.style.height = "14px";
  el.style.borderRadius = `${radius.full}px`;
  el.style.backgroundColor = color.primary;
  el.style.border = `3px solid ${color.surface}`;
  el.setAttribute("data-testid", "map-user-location");
  return el;
}

export function createPinElement(label: string): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "36px";
  el.style.height = "36px";
  el.style.borderRadius = `${radius.md}px`;
  el.style.backgroundColor = color.primary;
  el.style.border = `2px solid ${color.surface}`;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "grab";
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", label);
  el.setAttribute("data-testid", "map-draggable-pin");
  el.innerHTML = createMarkerSvgHtml("map-point", color.surface, 20);
  return el;
}

export function setupMapSourcesAndLayers(map: MLMap): void {
  if (!map.getSource(CELLS_SOURCE_ID)) {
    map.addSource(CELLS_SOURCE_ID, {
      type: "geojson",
      data: cellsToGeoJson([]),
    });
    map.addLayer({
      id: "wg-cells-fill",
      type: "fill",
      source: CELLS_SOURCE_ID,
      paint: {
        "fill-color": color.navy,
        "fill-opacity": ["get", "opacity"],
      },
    });
  }

  if (!map.getSource(USER_ACC_SOURCE_ID)) {
    map.addSource(USER_ACC_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: "wg-user-acc-fill",
      type: "fill",
      source: USER_ACC_SOURCE_ID,
      paint: {
        "fill-color": color.blue,
        "fill-opacity": 0.15,
      },
    });
  }

  if (!map.getSource(LINES_SOURCE_ID)) {
    map.addSource(LINES_SOURCE_ID, {
      type: "geojson",
      data: linesToGeoJson([]),
    });
    map.addLayer({
      id: "wg-lines-route",
      type: "line",
      source: LINES_SOURCE_ID,
      filter: ["==", ["get", "kind"], "route"],
      paint: {
        "line-color": color.navy,
        "line-width": 3,
      },
    });
    map.addLayer({
      id: "wg-lines-estimate",
      type: "line",
      source: LINES_SOURCE_ID,
      filter: ["==", ["get", "kind"], "estimate"],
      paint: {
        "line-color": color.navy,
        "line-width": 2.5,
        "line-dasharray": [2, 2],
      },
    });
  }
}

export function bindWebMapLifecycle(
  map: MLMap,
  handlers: {
    onReady: () => void;
    onError: () => void;
    onClick: (pt: LatLng) => void;
    onViewportMove: () => void;
  },
): void {
  map.on("load", handlers.onReady);
  map.on("error", handlers.onError);
  map.on("click", (e) => handlers.onClick({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
  map.on("zoomend", handlers.onViewportMove);
  map.on("moveend", handlers.onViewportMove);
}

export function setGeoJsonSourceData(map: MLMap, sourceId: string, data: unknown): void {
  const src = map.getSource(sourceId) as GeoJSONSource | undefined;
  src?.setData(data as Parameters<GeoJSONSource["setData"]>[0]);
}

export function updateCellsSource(map: MLMap, cells: readonly MapCellItem[]): void {
  setGeoJsonSourceData(map, CELLS_SOURCE_ID, cellsToGeoJson(cells));
}

export const EMPTY_FEATURE_COLLECTION = {
  type: "FeatureCollection" as const,
  features: [],
};

export function createDomDiv(): HTMLDivElement {
  return document.createElement("div");
}

export function bindPinDragEnd(pin: MLMarker, onMove: (pt: LatLng) => void): void {
  pin.on("dragend", () => {
    const next = pin.getLngLat();
    onMove({ lat: next.lat, lng: next.lng });
  });
}

export function updateLinesSource(map: MLMap, lines: readonly MapLineItem[]): void {
  setGeoJsonSourceData(map, LINES_SOURCE_ID, linesToGeoJson(lines));
}
