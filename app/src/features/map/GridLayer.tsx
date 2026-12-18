import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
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

// Web fallback: map overlay polygons/circles render nothing without react-native-maps.
export function GridLayer(_props: GridLayerProps): null {
  return null;
}

export function CoarseCellPolygon(_props: CoarseCellPolygonProps): null {
  return null;
}

export function RadiusOverlay(_props: RadiusOverlayProps): null {
  return null;
}

export function CoarseGridOverlayCaption(): ReactElement {
  const { t } = useTranslation();
  return (
    <View style={styles.captionStrip}>
      <Text variant="monoData">{t("hint.coarseGrid")}</Text>
      <Text variant="caption" tone="muted">
        10% / 25% / 50% / 75%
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
