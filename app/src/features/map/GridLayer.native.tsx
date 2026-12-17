import { useMemo, type ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Polygon } from "react-native-maps";
import { Text } from "@/components/ui/Text";
import type { MapRegion } from "@/config/environment";
import { coarsen } from "@/lib/geo";
import { color, space } from "@/theme/tokens";
import type {
  CoarseCellPolygonProps,
  DemandGridCell,
  GridLayerProps,
  RadiusOverlayProps,
} from "./GridLayer.types";

export type {
  CellBounds,
  CoarseCellPolygonProps,
  DemandGridCell,
  GridLayerProps,
  RadiusOverlayProps,
} from "./GridLayer.types";

const OPACITY_STEPS = [
  "rgba(0, 0, 0, 0.10)",
  "rgba(0, 0, 0, 0.25)",
  "rgba(0, 0, 0, 0.50)",
  "rgba(0, 0, 0, 0.75)",
] as const;

export function buildCoarseDemandGrid(
  points: readonly { lat: number; lng: number; weight?: number }[],
  cellMeters = 1000,
  minCount = 2,
): DemandGridCell[] {
  const buckets = new Map<string, DemandGridCell>();
  for (const pt of points) {
    const snapped = coarsen(pt.lat, pt.lng, cellMeters);
    const prev = buckets.get(snapped.cellId);
    const add = pt.weight ?? 1;
    if (prev) {
      prev.count += add;
    } else {
      buckets.set(snapped.cellId, {
        cellId: snapped.cellId,
        bounds: snapped.bounds,
        count: add,
      });
    }
  }
  return Array.from(buckets.values()).filter((cell) => cell.count >= minCount);
}

export function filterVisibleCells(
  cells: readonly DemandGridCell[],
  region?: MapRegion,
): DemandGridCell[] {
  if (!region) return [...cells];
  const minLat = region.latitude - region.latitudeDelta * 0.8;
  const maxLat = region.latitude + region.latitudeDelta * 0.8;
  const minLng = region.longitude - region.longitudeDelta * 0.8;
  const maxLng = region.longitude + region.longitudeDelta * 0.8;

  return cells.filter(
    (c) =>
      c.bounds.north >= minLat &&
      c.bounds.south <= maxLat &&
      c.bounds.east >= minLng &&
      c.bounds.west <= maxLng,
  );
}

export function stepFillForCount(count: number, maxCount: number): string {
  const ratio = maxCount > 0 ? count / maxCount : 0;
  if (ratio >= 0.75) return OPACITY_STEPS[3];
  if (ratio >= 0.5) return OPACITY_STEPS[2];
  if (ratio >= 0.25) return OPACITY_STEPS[1];
  return OPACITY_STEPS[0];
}

export function GridLayer({ cells, region }: GridLayerProps): ReactElement {
  const visible = useMemo(() => filterVisibleCells(cells, region), [cells, region]);
  const maxCount = useMemo(() => visible.reduce((max, c) => Math.max(max, c.count), 1), [visible]);

  return (
    <>
      {visible.map((cell) => (
        <Polygon
          key={cell.cellId}
          coordinates={[
            { latitude: cell.bounds.south, longitude: cell.bounds.west },
            { latitude: cell.bounds.north, longitude: cell.bounds.west },
            { latitude: cell.bounds.north, longitude: cell.bounds.east },
            { latitude: cell.bounds.south, longitude: cell.bounds.east },
          ]}
          strokeColor={color.border}
          strokeWidth={1}
          fillColor={stepFillForCount(cell.count, maxCount)}
        />
      ))}
    </>
  );
}

export function CoarseCellPolygon({ bounds }: CoarseCellPolygonProps): ReactElement {
  return (
    <Polygon
      coordinates={[
        { latitude: bounds.south, longitude: bounds.west },
        { latitude: bounds.north, longitude: bounds.west },
        { latitude: bounds.north, longitude: bounds.east },
        { latitude: bounds.south, longitude: bounds.east },
      ]}
      strokeColor={color.border}
      strokeWidth={1.5}
      fillColor="rgba(0, 0, 0, 0.10)"
    />
  );
}

export function RadiusOverlay({ center, radiusMeters }: RadiusOverlayProps): ReactElement {
  return (
    <Circle
      center={{ latitude: center.lat, longitude: center.lng }}
      radius={radiusMeters}
      strokeColor={color.border}
      strokeWidth={1.5}
      lineDashPattern={[6, 4]}
      fillColor="transparent"
    />
  );
}

export function CoarseGridOverlayCaption(): ReactElement {
  return (
    <View style={styles.captionStrip}>
      <Text variant="monoData">COARSE GRID · SYNTHETIC DATA</Text>
      <Text variant="caption" tone="muted">
        10% / 25% / 50% / 75% STEPS
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  captionStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: color.surfaceMuted,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
