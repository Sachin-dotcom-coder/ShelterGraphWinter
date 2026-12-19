import { describe, expect, it } from "vitest";
import {
  boundsOf,
  cellsToGeoJson,
  centerOf,
  circlePolygon,
  clusterMarkers,
  linesToGeoJson,
} from "../../src/features/map/geo";
import type { MapMarkerItem } from "../../src/features/map/WinterMap.types";
import { patchLayer } from "../../src/features/map/mapStyle";
import { color } from "../../src/theme/tokens";

describe("map pure geo helpers (MAP-2)", () => {
  it("computes boundsOf and centerOf for 0, 1, and multiple points", () => {
    expect(boundsOf([])).toBeNull();
    expect(centerOf([])).toBeNull();

    const one = boundsOf([{ lat: 28.61, lng: 77.21 }]);
    expect(one).toEqual({
      sw: { lat: 28.61, lng: 77.21 },
      ne: { lat: 28.61, lng: 77.21 },
    });
    expect(centerOf([{ lat: 28.61, lng: 77.21 }])).toEqual({ lat: 28.61, lng: 77.21 });

    const many = boundsOf([
      { lat: 28.5, lng: 77.1 },
      { lat: 28.7, lng: 77.3 },
      { lat: 28.6, lng: 77.2 },
    ]);
    expect(many).toEqual({
      sw: { lat: 28.5, lng: 77.1 },
      ne: { lat: 28.7, lng: 77.3 },
    });
    const center = centerOf([
      { lat: 28.5, lng: 77.1 },
      { lat: 28.7, lng: 77.3 },
    ]);
    expect(center?.lat).toBeCloseTo(28.6, 6);
    expect(center?.lng).toBeCloseTo(77.2, 6);
  });

  it("clusters dense markers via Supercluster while preserving total count", () => {
    const markers: MapMarkerItem[] = Array.from({ length: 40 }).map((_, idx) => ({
      id: `m-${idx}`,
      kind: "shelter",
      lat: 28.6 + (idx % 4) * 0.0005,
      lng: 77.2 + Math.floor(idx / 4) * 0.0005,
    }));

    const output = clusterMarkers(markers, 10, undefined, 10);
    const totalRepresented = output.reduce(
      (sum, item) => sum + (item.kind === "cluster" ? item.count : 1),
      0,
    );
    expect(totalRepresented).toBe(40);
    expect(output.some((item) => item.kind === "cluster")).toBe(true);

    const belowThreshold = clusterMarkers(markers.slice(0, 5), 10, undefined, 10);
    expect(belowThreshold).toHaveLength(5);
    expect(belowThreshold.every((item) => item.kind === "marker")).toBe(true);
  });

  it("patches MapLibre style layers with Warm Paper palette and hides POI/transit clutter (MAP-8)", () => {
    expect(patchLayer({ id: "background", type: "background" }).paint?.["background-color"]).toBe(
      color.mapLand,
    );
    expect(patchLayer({ id: "water", type: "fill" }).paint?.["fill-color"]).toBe(color.mapWater);
    expect(patchLayer({ id: "park-fill", type: "fill" }).paint?.["fill-color"]).toBe(color.mapPark);
    expect(patchLayer({ id: "road-casing", type: "line" }).paint?.["line-color"]).toBe(
      color.mapRoadCasing,
    );
    expect(patchLayer({ id: "poi-label", type: "symbol" }).layout?.visibility).toBe("none");
  });

  it("serializes lines, demand cells, and circle polygons in [lng, lat] GeoJSON order", () => {
    const lineGeo = linesToGeoJson([
      {
        id: "l-1",
        kind: "route",
        points: [
          { lat: 28.61, lng: 77.21 },
          { lat: 28.64, lng: 77.23 },
        ],
      },
      {
        id: "too-short",
        kind: "estimate",
        points: [{ lat: 28.61, lng: 77.21 }],
      },
    ]);
    expect(lineGeo.features).toHaveLength(1);
    expect(lineGeo.features[0]?.geometry.coordinates).toEqual([
      [77.21, 28.61],
      [77.23, 28.64],
    ]);

    const cellGeo = cellsToGeoJson([
      {
        id: "c-1",
        sw: { lat: 28.6, lng: 77.2 },
        ne: { lat: 28.61, lng: 77.22 },
        level: 2,
      },
    ]);
    expect(cellGeo.features[0]?.properties.opacity).toBe(0.45);
    const ring = cellGeo.features[0]?.geometry.coordinates[0] ?? [];
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual([77.2, 28.6]);
    expect(ring[4]).toEqual(ring[0]);

    const poly = circlePolygon({ lat: 28.6139, lng: 77.209 }, 500, 32);
    const polyRing = poly.geometry.coordinates[0] ?? [];
    expect(polyRing).toHaveLength(33);
    expect(polyRing[0]?.[0]).toBeGreaterThan(77.209);
    expect(polyRing[0]?.[1]).toBeCloseTo(28.6139, 4);
  });
});
