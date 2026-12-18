import Supercluster from "supercluster";
import type { LatLng, MapCellItem, MapLineItem, MapMarkerItem } from "./WinterMap.types";

export interface GeoBounds {
  sw: LatLng;
  ne: LatLng;
}

export type ClusteredMapItem =
  | {
      kind: "cluster";
      clusterId: number;
      id: string;
      lat: number;
      lng: number;
      count: number;
      expansionZoom: number;
    }
  | {
      kind: "marker";
      marker: MapMarkerItem;
    };

export interface GeoJsonLineFeature {
  type: "Feature";
  id: string;
  properties: {
    id: string;
    kind: "route" | "estimate";
  };
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
}

export interface GeoJsonLineCollection {
  type: "FeatureCollection";
  features: GeoJsonLineFeature[];
}

export interface GeoJsonCellFeature {
  type: "Feature";
  id: string;
  properties: {
    id: string;
    level: 0 | 1 | 2 | 3;
    opacity: number;
  };
  geometry: {
    type: "Polygon";
    coordinates: [number, number][][];
  };
}

export interface GeoJsonCellCollection {
  type: "FeatureCollection";
  features: GeoJsonCellFeature[];
}

export interface GeoJsonPolygonFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: {
    type: "Polygon";
    coordinates: [number, number][][];
  };
}

const CELL_OPACITY_BY_LEVEL: Record<0 | 1 | 2 | 3, number> = {
  0: 0.12,
  1: 0.25,
  2: 0.45,
  3: 0.65,
};

export function boundsOf(points: readonly LatLng[]): GeoBounds | null {
  if (points.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const pt of points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }

  return {
    sw: { lat: minLat, lng: minLng },
    ne: { lat: maxLat, lng: maxLng },
  };
}

export function centerOf(points: readonly LatLng[]): LatLng | null {
  const b = boundsOf(points);
  if (!b) return null;
  return {
    lat: (b.sw.lat + b.ne.lat) / 2,
    lng: (b.sw.lng + b.ne.lng) / 2,
  };
}

export function clusterMarkers(
  markers: readonly MapMarkerItem[],
  zoom: number,
  bounds?: GeoBounds | null,
  threshold = 24,
): ClusteredMapItem[] {
  if (markers.length === 0) return [];
  if (markers.length <= threshold) {
    return markers.map((marker) => ({ kind: "marker", marker }));
  }

  const index = new Supercluster<{ marker: MapMarkerItem }>({
    radius: 48,
    maxZoom: 16,
  });

  index.load(
    markers.map((marker) => ({
      type: "Feature" as const,
      properties: { marker },
      geometry: {
        type: "Point" as const,
        coordinates: [marker.lng, marker.lat],
      },
    })),
  );

  const computedBounds = bounds ?? boundsOf(markers);
  const bbox: [number, number, number, number] = computedBounds
    ? [
        computedBounds.sw.lng - 0.5,
        computedBounds.sw.lat - 0.5,
        computedBounds.ne.lng + 0.5,
        computedBounds.ne.lat + 0.5,
      ]
    : [-180, -85, 180, 85];

  const clampedZoom = Math.max(0, Math.min(20, Math.round(zoom)));
  const clusters = index.getClusters(bbox, clampedZoom);

  return clusters.map((feature): ClusteredMapItem => {
    const props = feature.properties as
      { cluster: true; cluster_id: number; point_count: number } | { marker: MapMarkerItem };

    if ("cluster" in props && props.cluster) {
      const [lng, lat] = feature.geometry.coordinates as [number, number];
      let expansionZoom = Math.min(18, clampedZoom + 2);
      try {
        expansionZoom = index.getClusterExpansionZoom(props.cluster_id);
      } catch {
        // Keep safe fallback zoom when cluster_id leaves index range
      }
      return {
        kind: "cluster",
        clusterId: props.cluster_id,
        id: `cluster-${props.cluster_id}`,
        lat,
        lng,
        count: props.point_count,
        expansionZoom,
      };
    }

    return {
      kind: "marker",
      marker: (props as { marker: MapMarkerItem }).marker,
    };
  });
}

export function linesToGeoJson(lines: readonly MapLineItem[]): GeoJsonLineCollection {
  return {
    type: "FeatureCollection",
    features: lines
      .filter((line) => line.points.length >= 2)
      .map((line) => ({
        type: "Feature" as const,
        id: line.id,
        properties: {
          id: line.id,
          kind: line.kind,
        },
        geometry: {
          type: "LineString" as const,
          coordinates: line.points.map((pt): [number, number] => [pt.lng, pt.lat]),
        },
      })),
  };
}

export function cellsToGeoJson(cells: readonly MapCellItem[]): GeoJsonCellCollection {
  return {
    type: "FeatureCollection",
    features: cells.map((cell) => ({
      type: "Feature" as const,
      id: cell.id,
      properties: {
        id: cell.id,
        level: cell.level,
        opacity: CELL_OPACITY_BY_LEVEL[cell.level],
      },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [cell.sw.lng, cell.sw.lat],
            [cell.ne.lng, cell.sw.lat],
            [cell.ne.lng, cell.ne.lat],
            [cell.sw.lng, cell.ne.lat],
            [cell.sw.lng, cell.sw.lat],
          ],
        ],
      },
    })),
  };
}

export function circlePolygon(center: LatLng, meters: number, steps = 48): GeoJsonPolygonFeature {
  const safeMeters = Math.max(0, meters);
  const safeSteps = Math.max(8, Math.round(steps));
  const earthRadiusMeters = 6_371_000;
  const latRad = (center.lat * Math.PI) / 180;
  const dLat = (safeMeters / earthRadiusMeters) * (180 / Math.PI);
  const cosLat = Math.max(0.01, Math.cos(latRad));
  const dLng = dLat / cosLat;

  const ring: [number, number][] = [];
  for (let i = 0; i <= safeSteps; i += 1) {
    const theta = (i / safeSteps) * 2 * Math.PI;
    ring.push([center.lng + dLng * Math.cos(theta), center.lat + dLat * Math.sin(theta)]);
  }

  return {
    type: "Feature",
    properties: { meters: safeMeters },
    geometry: {
      type: "Polygon",
      coordinates: [ring],
    },
  };
}
