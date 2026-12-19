export type FormatLang = "en" | "hi";

export function getIntlLocale(lang: FormatLang = "en"): string {
  return lang === "hi" ? "hi-IN-u-nu-latn" : "en-US";
}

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
  lang: FormatLang = "en",
): string {
  if (isoOrDate === undefined || isoOrDate === null) {
    return lang === "hi" ? "अज्ञात" : "UNKNOWN";
  }
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  const ts = date.getTime();
  if (!Number.isFinite(ts)) {
    return lang === "hi" ? "अज्ञात" : "UNKNOWN";
  }
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (lang === "hi") {
    if (diffMin < 1) return "अभी";
    if (diffMin < 60) return `${diffMin} मिनट पहले`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} घंटे पहले`;
    const diffDays = Math.floor(diffHr / 24);
    return `${diffDays} दिन पहले`;
  }
  if (diffMin < 1) return "JUST NOW";
  if (diffMin < 60) return `${diffMin} MIN AGO`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} HR AGO`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} D AGO`;
}

export function formatDistance(km?: number | null, lang: FormatLang = "en"): string {
  if (km === undefined || km === null || !Number.isFinite(km) || km < 0) {
    return lang === "hi" ? "दूरी अज्ञात" : "DIST UNAVAILABLE";
  }
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return lang === "hi" ? `${meters} मी` : `${meters} M`;
  }
  return lang === "hi" ? `${km.toFixed(1)} किमी` : `${km.toFixed(1)} KM`;
}

export function formatEta(minutes?: number | null, lang: FormatLang = "en"): string {
  if (minutes === undefined || minutes === null || !Number.isFinite(minutes) || minutes < 0) {
    return lang === "hi" ? "समय अज्ञात" : "ETA UNAVAILABLE";
  }
  return lang === "hi" ? `${Math.round(minutes)} मिनट` : `${Math.round(minutes)} MIN`;
}

export function formatBeds(
  available?: number | null,
  capacity?: number | null,
  lang: FormatLang = "en",
): string {
  if (available === undefined || available === null || !Number.isFinite(available)) {
    return "--/--";
  }
  if (capacity === undefined || capacity === null || !Number.isFinite(capacity)) {
    const openWord = lang === "hi" ? "खुले" : "OPEN";
    return `${Math.max(0, Math.round(available))} ${openWord}`;
  }
  return `${Math.max(0, Math.round(available))}/${Math.max(0, Math.round(capacity))}`;
}

export function formatCount(value?: number | null, lang: FormatLang = "en"): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "0";
  const rounded = Math.round(value);
  try {
    return rounded.toLocaleString(getIntlLocale(lang));
  } catch {
    return rounded.toLocaleString("en-GB");
  }
}

export function formatDurationSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = String(clamped % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}
