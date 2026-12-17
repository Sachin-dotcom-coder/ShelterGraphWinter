import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PublicShelter } from "@/api/client";

const CACHE_KEY = "winterlink.publicSheltersCache";
export const DEFAULT_MAX_CACHE_AGE_MS = 30 * 60 * 1000;

export interface CachedSheltersPayload {
  cachedAt: string;
  shelters: PublicShelter[];
}

export async function savePublicSheltersCache(shelters: readonly PublicShelter[]): Promise<void> {
  const payload: CachedSheltersPayload = {
    cachedAt: new Date().toISOString(),
    shelters: [...shelters],
  };
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
}

export async function loadPublicSheltersCache(
  maxAgeMs = DEFAULT_MAX_CACHE_AGE_MS,
  nowMs = Date.now(),
): Promise<{ shelters: PublicShelter[]; cachedAt: string; isOutdated: boolean } | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachedSheltersPayload>;
    if (!Array.isArray(parsed.shelters) || typeof parsed.cachedAt !== "string") {
      return null;
    }
    const ageMs = nowMs - Date.parse(parsed.cachedAt);
    return {
      shelters: parsed.shelters,
      cachedAt: parsed.cachedAt,
      isOutdated: !Number.isFinite(ageMs) || ageMs > maxAgeMs,
    };
  } catch {
    return null;
  }
}
