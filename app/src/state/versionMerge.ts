export interface VersionedEntity {
  id: string;
  version: number;
}

function stableEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Version-aware cache merge (C3): keeps whichever entity has the higher version.
 * Logs a dev warning if equal versions arrive with differing payloads.
 */
export function mergeByVersion<T extends VersionedEntity>(existing: T | undefined, incoming: T): T {
  if (!existing) return incoming;
  if (incoming.version > existing.version) return incoming;
  if (incoming.version < existing.version) return existing;

  const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
  if (isDev && !stableEqual(existing, incoming)) {
    console.warn(
      `[VersionMerge] Equal version (${incoming.version}) for entity "${incoming.id}" returned differing content.`,
    );
  }
  return incoming;
}

export function mergeEntityListByVersion<T extends VersionedEntity>(
  existingList: readonly T[] | undefined,
  incomingList: readonly T[],
): T[] {
  if (!existingList || existingList.length === 0) {
    return [...incomingList];
  }
  const existingMap = new Map<string, T>();
  for (const item of existingList) {
    existingMap.set(item.id, item);
  }
  return incomingList.map((incoming) => mergeByVersion(existingMap.get(incoming.id), incoming));
}

export function mergeSnapshotByVersion<T extends { snapshotVersion: number }>(
  existing: T | undefined,
  incoming: T,
): T {
  if (!existing) return incoming;
  if (incoming.snapshotVersion < existing.snapshotVersion) {
    return existing;
  }
  return incoming;
}
