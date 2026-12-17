import { useMemo } from "react";
import Supercluster from "supercluster";
import type { MapRegion } from "@/config/environment";

export interface ClusterablePoint<T> {
  id: string;
  lat: number;
  lng: number;
  data: T;
}

export type ClusteredOutput<T> =
  | {
      kind: "cluster";
      clusterId: number;
      lat: number;
      lng: number;
      count: number;
      expansionZoom: number;
    }
  | {
      kind: "point";
      id: string;
      lat: number;
      lng: number;
      data: T;
    };

export function regionToZoom(longitudeDelta: number): number {
  const safeDelta = Math.max(0.0005, Math.min(360, longitudeDelta));
  return Math.max(1, Math.min(20, Math.round(Math.log2(360 / safeDelta))));
}

export function clusterPoints<T>(
  points: readonly ClusterablePoint<T>[],
  region: MapRegion,
  threshold = 24,
): ClusteredOutput<T>[] {
  if (points.length <= threshold) {
    return points.map((p) => ({
      kind: "point",
      id: p.id,
      lat: p.lat,
      lng: p.lng,
      data: p.data,
    }));
  }

  const index = new Supercluster<{ item: ClusterablePoint<T> }>({
    radius: 48,
    maxZoom: 16,
  });

  index.load(
    points.map((p) => ({
      type: "Feature" as const,
      properties: { item: p },
      geometry: {
        type: "Point" as const,
        coordinates: [p.lng, p.lat],
      },
    })),
  );

  const bbox: [number, number, number, number] = [
    region.longitude - region.longitudeDelta * 0.75,
    region.latitude - region.latitudeDelta * 0.75,
    region.longitude + region.longitudeDelta * 0.75,
    region.latitude + region.latitudeDelta * 0.75,
  ];
  const zoom = regionToZoom(region.longitudeDelta);
  const clusters = index.getClusters(bbox, zoom);

  return clusters.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const props = feature.properties as
      | { cluster: true; cluster_id: number; point_count: number }
      | { cluster?: false; item: ClusterablePoint<T> };

    if ("cluster" in props && props.cluster) {
      return {
        kind: "cluster",
        clusterId: props.cluster_id,
        lat: lat ?? 0,
        lng: lng ?? 0,
        count: props.point_count,
        expansionZoom: index.getClusterExpansionZoom(props.cluster_id),
      };
    }

    const item = (props as { item: ClusterablePoint<T> }).item;
    return {
      kind: "point",
      id: item.id,
      lat: item.lat,
      lng: item.lng,
      data: item.data,
    };
  });
}

export function useClusteredPoints<T>(
  points: readonly ClusterablePoint<T>[],
  region: MapRegion,
  threshold = 24,
): ClusteredOutput<T>[] {
  return useMemo(() => clusterPoints(points, region, threshold), [points, region, threshold]);
}
