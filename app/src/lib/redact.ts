const SENSITIVE_KEYS = new Set([
  "precisecoordinates",
  "pickup",
  "lat",
  "lng",
  "latitude",
  "longitude",
  "coordinates",
  "coarsecoordinates",
  "accesstoken",
  "refreshtoken",
  "authorization",
]);

export function redact<T>(input: T): T {
  if (input === null || input === undefined || typeof input !== "object") {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => redact(item)) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      result[key] = "[REDACTED]";
    } else {
      result[key] = redact(value);
    }
  }
  return result as T;
}
