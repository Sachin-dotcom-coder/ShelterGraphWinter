import { describe, expect, it } from "vitest";
import type { CommittedAssignment, CoordinatorState } from "../../src/api/client";
import { keepNewestAssignments, keepNewestState } from "../../src/query/reconciliation";

function row(version: number): CommittedAssignment {
  return {
    id: "a",
    planId: "p",
    requestId: "r",
    shelterId: "s",
    mode: "ASSISTED",
    teamId: "t",
    groupSize: 1,
    status: version === 1 ? "RESERVED" : "PICKED_UP",
    version,
  };
}

describe("operational synchronization", () => {
  it("keeps a newer assignment and accepts a later empty server result", () => {
    expect(keepNewestAssignments([row(2)], [row(1)])).toEqual([row(2)]);
    expect(keepNewestAssignments([row(2)], [])).toEqual([]);
  });
  it("ignores delayed snapshots", () => {
    const latest: CoordinatorState = {
      snapshotVersion: 8,
      generatedAt: "",
      shelters: [],
      requests: [],
      teams: [],
      committedAssignments: [],
    };
    expect(keepNewestState(latest, { ...latest, snapshotVersion: 7 })).toBe(latest);
  });
});
