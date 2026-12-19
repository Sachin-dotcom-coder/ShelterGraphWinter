import { describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../src/api/client";
import { describeAppError, mapErrorToAppError } from "../../src/api/errorMap";
import { guardPressHandler } from "../../src/components/ui/Button";
import { resolveGridColumns } from "../../src/components/ui/HairlineGrid";
import { computeHeroFontSize } from "../../src/components/ui/HeroNumeral";
import { clearErrorLog, getRecentErrors, redactLogText } from "../../src/lib/logger";
import { filterAndSortShelters } from "../../src/features/community/shelterFilters";
import { requestFormSchema } from "../../src/features/community/validation";
import { translateUnassignedReason } from "../../src/features/coordinator/reasonCopy";
import { INITIAL_PLAYBACK_STATE, playbackReducer } from "../../src/features/lab/playbackReducer";
import { clusterPoints } from "../../src/features/map/useClusteredPoints";
import {
  formatBeds,
  formatCount,
  formatDistance,
  formatDurationSeconds,
  formatEta,
  formatLocalTime,
  formatRelative,
} from "../../src/lib/format";
import { coarsen, estimateTravelMinutes, haversineKm } from "../../src/lib/geo";
import { redact } from "../../src/lib/redact";
import {
  getNextResponderAction,
  getRequestStepNumber,
  isTerminalRequestStatus,
  isValidResponderTransition,
} from "../../src/lib/stateMachines";
import {
  buildDeterministicSimRun,
  INITIAL_SHELTERS,
  shelterToPublic,
} from "../../src/mocks/fixtures/data";
import { mockTransport, resetMockState } from "../../src/mocks/transport";
import { createAppQueryClient, shouldDehydratePublicQuery } from "../../src/state/queryClient";
import { useDevScenarioStore } from "../../src/state/stores";
import { mergeByVersion, mergeEntityListByVersion } from "../../src/state/versionMerge";

describe("Track C/K1 pure utilities and state", () => {
  it("keeps cached responder assignments isolated between session clients", () => {
    const first = createAppQueryClient();
    const second = createAppQueryClient();
    const key = ["assignments", "mine"];
    first.setQueryData(key, [{ id: "first-session-assignment" }]);
    expect(second.getQueryData(key)).toBeUndefined();
    first.clear();
    expect(first.getQueryData(key)).toBeUndefined();
  });

  it("formats distances, beds, counts, ETAs, and times", () => {
    expect(formatDistance(0.85)).toBe("850 M");
    expect(formatDistance(3.24)).toBe("3.2 KM");
    expect(formatDistance(null)).toBe("DIST UNAVAILABLE");
    expect(formatEta(14)).toBe("14 MIN");
    expect(formatEta(undefined)).toBe("ETA UNAVAILABLE");
    expect(formatBeds(12, 40)).toBe("12/40");
    expect(formatCount(1284)).toBe("1,284");
    expect(formatDurationSeconds(7)).toBe("0:07");
    expect(formatLocalTime("invalid")).toBe("--:--");
    const now = Date.parse("2026-12-17T12:10:00Z");
    expect(formatRelative("2026-12-17T12:07:00Z", now)).toBe("3 MIN AGO");
  });

  it("coarsens coordinates deterministically and computes haversine distance", () => {
    const a = coarsen(28.6448, 77.2167, 1000);
    const b = coarsen(28.6448, 77.2167, 1000);
    expect(a).toEqual(b);
    expect(a.cellId).toMatch(/^CELL-/);
    const km = haversineKm({ lat: 28.6675, lng: 77.2283 }, { lat: 28.5892, lng: 77.2569 });
    expect(km).toBeGreaterThan(8);
    expect(km).toBeLessThan(10);
    expect(estimateTravelMinutes(km)).toBeGreaterThan(15);
  });

  it("redacts sensitive coordinate and auth fields before logging (J7)", () => {
    const cleaned = redact({
      id: "req-1",
      groupSize: 3,
      pickup: { preciseCoordinates: { lat: 28.65, lng: 77.22 } },
      accessToken: "secret-jwt",
    });
    expect(cleaned.id).toBe("req-1");
    expect(cleaned.pickup).toBe("[REDACTED]");
    expect(cleaned.accessToken).toBe("[REDACTED]");
  });

  it("keeps higher version on out-of-order responses and warns on equal-version mismatch (C3)", () => {
    const v5 = { id: "req-1", version: 5, status: "RESERVED" };
    const v4 = { id: "req-1", version: 4, status: "VERIFIED" };
    expect(mergeByVersion(v5, v4)).toEqual(v5);
    expect(mergeByVersion(v4, v5)).toEqual(v5);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mergeByVersion(
      { id: "req-1", version: 5, status: "A" },
      { id: "req-1", version: 5, status: "B" },
    );
    expect(warnSpy).toHaveBeenCalledOnce();
    warnSpy.mockRestore();

    const list = mergeEntityListByVersion([v5], [v4]);
    expect(list[0]?.version).toBe(5);
  });

  it("maps HTTP/network errors into AppError and UI specs (C9)", () => {
    const err409 = mapErrorToAppError(
      new ApiClientError(409, "Conflict", {
        code: "STALE_PLAN",
        message: "Stale plan",
        requestId: "REQ-409",
        retryable: false,
      }),
    );
    expect(err409.kind).toBe("conflict");
    expect(err409.requestId).toBe("REQ-409");
    expect(describeAppError(err409).isConflict).toBe(true);

    const err429 = mapErrorToAppError(new ApiClientError(429, "Limit"));
    expect(err429.kind).toBe("rateLimited");
    expect(describeAppError(err429).message).toContain("Too many requests");
  });

  it("enforces request & responder state machines (E9, G3)", () => {
    expect(getRequestStepNumber("RESERVED", false)).toEqual({ current: 3, total: 5 });
    expect(getRequestStepNumber("ADMITTED", true)).toEqual({ current: 4, total: 4 });
    expect(isTerminalRequestStatus("ADMITTED")).toBe(true);
    expect(isTerminalRequestStatus("RESERVED")).toBe(false);

    expect(getNextResponderAction("RESERVED", "ASSISTED")).toEqual({
      nextStatus: "PICKED_UP",
      label: "MARK PICKED UP",
    });
    expect(getNextResponderAction("PICKED_UP", "ASSISTED")).toEqual({
      nextStatus: "ADMITTED",
      label: "MARK ADMITTED",
    });
    expect(getNextResponderAction("RESERVED", "SELF_TRAVEL")).toBeNull();
    expect(isValidResponderTransition("RESERVED", "ADMITTED")).toBe(false);
    expect(isValidResponderTransition("RESERVED", "PICKED_UP")).toBe(true);
  });

  it("validates request form inputs and responsive layout helpers (B13, B3, E7)", () => {
    expect(
      requestFormSchema.safeParse({
        source: "SELF",
        groupSize: 0,
        requirements: ["family"],
        selfTravel: false,
      }).success,
    ).toBe(false);

    expect(computeHeroFontSize("142")).toBe(88);
    expect(computeHeroFontSize("1,284")).toBe(76);
    expect(resolveGridColumns(3, 320, true)).toBe(2);
    expect(resolveGridColumns(3, 360, true)).toBe(3);
  });

  it("restricts offline query dehydration strictly to public shelters (C2, J7)", () => {
    expect(shouldDehydratePublicQuery(["shelters", "list", {}])).toBe(true);
    expect(shouldDehydratePublicQuery(["requests", "detail", "req-1"])).toBe(false);
    expect(shouldDehydratePublicQuery(["assignments", "mine"])).toBe(false);
    expect(shouldDehydratePublicQuery(["state", "snapshot", "ws"])).toBe(false);
  });

  it("filters/sorts shelters with closed last and clusters large point sets (D5, E3)", () => {
    const publicShelters = INITIAL_SHELTERS.map((s) => shelterToPublic(s, "2026-12-17T14:00:00Z"));
    const sorted = filterAndSortShelters(publicShelters, [], "NEAREST", null);
    expect(sorted[sorted.length - 1]?.shelter.status).toBe("CLOSED");

    const pts = Array.from({ length: 40 }).map((_, idx) => ({
      id: `p-${idx}`,
      lat: 28.64 + (idx % 5) * 0.001,
      lng: 77.22 + Math.floor(idx / 5) * 0.001,
      data: idx,
    }));
    const clustered = clusterPoints(pts, {
      latitude: 28.64,
      longitude: 77.22,
      latitudeDelta: 0.5,
      longitudeDelta: 0.5,
    });
    expect(clustered.length).toBeLessThan(pts.length);
  });

  it("reduces Resilience Lab playback deterministically (H3, H5)", () => {
    const run = buildDeterministicSimRun(4821, "cold-wave-greedy-loses");
    let st = playbackReducer(INITIAL_PLAYBACK_STATE, { type: "LOAD_RUN", run });
    expect(st.cursor).toBe(0);
    st = playbackReducer(st, { type: "PLAY" });
    expect(st.isPlaying).toBe(true);
    st = playbackReducer(st, { type: "STEP" });
    expect(st.cursor).toBe(1);
    st = playbackReducer(st, { type: "SET_SPEED", speed: 4 });
    expect(st.speed).toBe(4);
    st = playbackReducer(st, { type: "RESET" });
    expect(st.cursor).toBe(0);
    expect(st.isPlaying).toBe(false);
  });

  it("translates all solver unassigned reason codes without invented counterfactuals (F6)", () => {
    expect(translateUnassignedReason("no_compatible_shelter")).toContain("No open shelter");
    expect(translateUnassignedReason("insufficient_capacity")).toContain("enough free beds");
    expect(translateUnassignedReason("no_team")).toContain("team");
  });

  it("executes full end-to-end mock workflow with idempotency, 409 conflicts, and shelter closure", async () => {
    resetMockState();
    useDevScenarioStore.getState().resetScenario();
    useDevScenarioStore.getState().setLatencyMs(0);

    const created1 = await mockTransport.createRequest(
      {
        source: "SELF",
        groupSize: 2,
        requirements: ["family"],
        coarseCoordinates: { lat: 28.65, lng: 77.22 },
      },
      "idem-req-1",
    );
    const createdDup = await mockTransport.createRequest(
      {
        source: "SELF",
        groupSize: 2,
        requirements: ["family"],
        coarseCoordinates: { lat: 28.65, lng: 77.22 },
      },
      "idem-req-1",
    );
    expect(createdDup.id).toBe(created1.id);

    const verified = await mockTransport.verifyRequest(
      created1.id,
      { urgency: 5, approvedMode: "ASSISTED", expectedVersion: 1 },
      "idem-verify-1",
    );
    expect(verified.status).toBe("VERIFIED");

    const plan = await mockTransport.createPlan({ solver: "cpsat" }, "idem-plan-1");
    expect(plan.assignments.length).toBeGreaterThan(0);

    const candidate = plan.assignments[0]!;
    const approval = await mockTransport.approvePlan(
      plan.id,
      {
        assignmentIds: [candidate.id],
        expectedPlanVersion: plan.version,
        snapshotVersion: plan.snapshotVersion,
      },
      "idem-approve-1",
    );
    expect(approval.committedAssignmentIds.length).toBe(1);

    // Approving with stale plan version must reject with 409
    await expect(
      mockTransport.approvePlan(
        plan.id,
        {
          assignmentIds: [candidate.id],
          expectedPlanVersion: 1,
          snapshotVersion: 1,
        },
        "idem-approve-stale",
      ),
    ).rejects.toMatchObject({ status: 409 });

    // Closing shelter flags active commitments NEEDS_REVIEW without deleting them
    const closure = await mockTransport.closeShelter(
      candidate.shelterId,
      { expectedVersion: 2, reason: "Heating outage" },
      "idem-close-1",
    );
    expect(closure.status).toBe("CLOSED");
    expect(closure.affectedAssignmentIds.length).toBeGreaterThanOrEqual(1);
  });

  it("guards sync/async handler errors and redacts logger ring buffer (SAFE-2, SAFE-3)", async () => {
    clearErrorLog();
    const guardedSync = guardPressHandler(() => {
      throw new Error("boom at 28.64481, 77.21671 Bearer secretToken123");
    }, "test.sync");
    expect(() => guardedSync()).not.toThrow();

    const guardedAsync = guardPressHandler(async () => {
      throw new Error("async failure for user@example.com");
    }, "test.async");
    expect(() => guardedAsync()).not.toThrow();
    await new Promise((r) => setTimeout(r, 10));

    const events = getRecentErrors();
    expect(events.length).toBeGreaterThanOrEqual(2);
    const joined = events.map((e) => e.message).join(" | ");
    expect(joined).not.toContain("28.64481");
    expect(joined).not.toContain("secretToken123");
    expect(joined).not.toContain("user@example.com");
    expect(redactLogText("Bearer abc.def at 28.61391")).toBe("Bearer [REDACTED] at [COORD]");
  });
});
