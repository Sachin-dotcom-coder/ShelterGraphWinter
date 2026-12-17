import type { CommittedAssignment, CoordinatorState } from "../api/client";

export function keepNewestState(current: CoordinatorState | undefined, incoming: CoordinatorState) {
  return current && current.snapshotVersion > incoming.snapshotVersion ? current : incoming;
}

export function keepNewestAssignments(
  current: CommittedAssignment[] | undefined,
  incoming: CommittedAssignment[],
) {
  const versions = new Map(current?.map((row) => [row.id, row]));
  return incoming.map((row) => {
    const known = versions.get(row.id);
    return known && known.version > row.version ? known : row;
  });
}
