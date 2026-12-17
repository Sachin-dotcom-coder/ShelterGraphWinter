export function formatLocalTime(isoOrDate?: string | number | Date | null): string {
  if (isoOrDate === undefined || isoOrDate === null) return "--:--";
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (!Number.isFinite(date.getTime())) return "--:--";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatRelative(
  isoOrDate?: string | number | Date | null,
  nowMs: number = Date.now(),
): string {
  if (isoOrDate === undefined || isoOrDate === null) return "UNKNOWN";
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  const ts = date.getTime();
  if (!Number.isFinite(ts)) return "UNKNOWN";
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (diffMin < 1) return "JUST NOW";
  if (diffMin < 60) return `${diffMin} MIN AGO`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} HR AGO`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} D AGO`;
}

export function formatDistance(km?: number | null): string {
  if (km === undefined || km === null || !Number.isFinite(km) || km < 0) {
    return "DIST UNAVAILABLE";
  }
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${meters} M`;
  }
  return `${km.toFixed(1)} KM`;
}

export function formatEta(minutes?: number | null): string {
  if (minutes === undefined || minutes === null || !Number.isFinite(minutes) || minutes < 0) {
    return "ETA UNAVAILABLE";
  }
  return `${Math.round(minutes)} MIN`;
}

export function formatBeds(available?: number | null, capacity?: number | null): string {
  if (available === undefined || available === null || !Number.isFinite(available)) {
    return "--/--";
  }
  if (capacity === undefined || capacity === null || !Number.isFinite(capacity)) {
    return `${Math.max(0, Math.round(available))} OPEN`;
  }
  return `${Math.max(0, Math.round(available))}/${Math.max(0, Math.round(capacity))}`;
}

export function formatCount(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString("en-US");
}

export function formatDurationSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = String(clamped % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}
