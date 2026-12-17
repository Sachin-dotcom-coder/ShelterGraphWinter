import type { MapRegion } from "@/config/environment";
import type { LatLng } from "@/lib/geo";

export interface CellBounds {
  south: number;
  north: number;
  west: number;
  east: number;
}

export interface DemandGridCell {
  cellId: string;
  bounds: CellBounds;
  count: number;
}

export interface GridLayerProps {
  cells: readonly DemandGridCell[];
  region?: MapRegion;
}

export interface RadiusOverlayProps {
  center: LatLng;
  radiusMeters: number;
}

export interface CoarseCellPolygonProps {
  bounds: CellBounds;
}
