import type { StyleSpecification } from "maplibre-gl";
import { environment } from "@/config/environment";
import { color } from "@/theme/tokens";
import { MAP_STYLE } from "./mapConfig";

export type { StyleSpecification };

export interface StyleLayerLike {
  id: string;
  type: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface MapLibreStyleLike {
  version: number;
  layers: StyleLayerLike[];
  [key: string]: unknown;
}

let cachedStyle: StyleSpecification | null = null;

/**
 * Repaints an OpenStreetMap / OpenFreeMap vector style layer with design.md v3 map tokens
 * and hides noisy POI, transit, and aeroway clutter.
 */
export function patchLayer(layer: StyleLayerLike): StyleLayerLike {
  const id = String(layer.id ?? "").toLowerCase();
  const paint: Record<string, unknown> = { ...(layer.paint ?? {}) };
  const layout: Record<string, unknown> = { ...(layer.layout ?? {}) };

  if (layer.type === "background") {
    paint["background-color"] = color.mapLand;
  } else if (layer.type === "fill" && /water/.test(id)) {
    paint["fill-color"] = color.mapWater;
  } else if (layer.type === "fill" && /(park|wood|forest|grass|landcover|green|garden)/.test(id)) {
    paint["fill-color"] = color.mapPark;
  } else if (layer.type === "fill" && /building/.test(id)) {
    paint["fill-color"] = color.mapBuilding;
    paint["fill-outline-color"] = color.mapRoadCasing;
  } else if (
    layer.type === "line" &&
    /(road|street|motorway|trunk|primary|secondary|tertiary|minor|service|path|bridge|tunnel)/.test(
      id,
    )
  ) {
    paint["line-color"] = /casing/.test(id) ? color.mapRoadCasing : color.mapRoad;
  } else if (layer.type === "symbol") {
    if (/(poi|transit|aeroway|rail|subway)/.test(id)) {
      layout.visibility = "none";
    } else {
      paint["text-color"] = color.mapLabel;
      paint["text-halo-color"] = color.mapLabelHalo;
      paint["text-halo-width"] = 1.2;
    }
  }

  return {
    ...layer,
    paint,
    ...(Object.keys(layout).length > 0 ? { layout } : {}),
  };
}

/**
 * Fetches and patches OpenFreeMap Liberty style with Warm Paper palette,
 * falling back cleanly to the offline-safe raster style on network or parse error.
 */
export async function loadWinterStyle(
  styleUrl: string = environment.mapStyleUrl,
): Promise<string | StyleSpecification> {
  if (cachedStyle) return cachedStyle;
  if (!styleUrl || styleUrl.includes("REPLACE_ME")) return MAP_STYLE;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(styleUrl, { signal: controller.signal });
    if (!res.ok) return MAP_STYLE;
    const raw = (await res.json()) as MapLibreStyleLike;
    if (!raw || !Array.isArray(raw.layers)) return MAP_STYLE;
    const patched = {
      ...raw,
      layers: raw.layers.map(patchLayer),
    } as unknown as StyleSpecification;
    cachedStyle = patched;
    return patched;
  } catch {
    return MAP_STYLE;
  } finally {
    clearTimeout(timer);
  }
}
