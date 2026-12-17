export interface LatLng {
  lat: number;
  lng: number;
}

export interface CoarseCell {
  lat: number;
  lng: number;
  cellId: string;
  bounds: {
    south: number;
    north: number;
    west: number;
    east: number;
  };
}

const EARTH_RADIUS_KM = 6371;
const METERS_PER_DEGREE_LAT = 111_320;

export function coarsen(lat: number, lng: number, cellMeters = 1000): CoarseCell {
  const safeMeters = Math.max(100, cellMeters);
  const latStep = safeMeters / METERS_PER_DEGREE_LAT;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const lngStep = safeMeters / (METERS_PER_DEGREE_LAT * cosLat);

  const row = Math.floor(lat / latStep);
  const col = Math.floor(lng / lngStep);

  const south = Number((row * latStep).toFixed(5));
  const north = Number(((row + 1) * latStep).toFixed(5));
  const west = Number((col * lngStep).toFixed(5));
  const east = Number(((col + 1) * lngStep).toFixed(5));

  const centerLat = Number(((south + north) / 2).toFixed(4));
  const centerLng = Number(((west + east) / 2).toFixed(4));

  return {
    lat: centerLat,
    lng: centerLng,
    cellId: `CELL-${row}:${col}`,
    bounds: { south, north, west, east },
  };
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function estimateTravelMinutes(km: number, speedKmh = 24): number {
  if (!Number.isFinite(km) || km <= 0) return 1;
  return Math.max(1, Math.round((km / speedKmh) * 60));
}

export function boundsFor(points: readonly LatLng[]) {
  if (points.length === 0) {
    return {
      latitude: 28.6448,
      longitude: 77.2167,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };
  }
  let minLat = points[0]!.lat;
  let maxLat = points[0]!.lat;
  let minLng = points[0]!.lng;
  let maxLng = points[0]!.lng;
  for (const pt of points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.4),
    longitudeDelta: Math.max(0.02, (maxLng - minLng) * 1.4),
  };
}
