import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../src/auth/AuthProvider";
import {
  loadPublicSheltersCache,
  savePublicSheltersCache,
} from "../../src/features/offline/publicShelterCache";
import { diffSnapshots, PlanScreen } from "../../src/features/coordinator/PlanScreen";
import { UNASSIGNED_REASON_COPY } from "../../src/features/coordinator/reasonCopy";
import { SheltersHomeScreen } from "../../src/features/community/SheltersHomeScreen";
import { LocationConfirmScreen } from "../../src/features/community/LocationConfirmScreen";
import { RequestFormScreen } from "../../src/features/community/RequestFormScreen";
import { MyStatusScreen } from "../../src/features/community/MyStatusScreen";
import { QueueScreen } from "../../src/features/coordinator/QueueScreen";
import { CoordinatorSheltersScreen } from "../../src/features/coordinator/CoordinatorSheltersScreen";
import { ResponderTasksScreen } from "../../src/features/responder/ResponderTasksScreen";
import { ResilienceLabScreen } from "../../src/features/lab/ResilienceLabScreen";
import { GalleryScreen } from "../../src/features/dev/GalleryScreen";
import { DevPanelScreen } from "../../src/features/dev/DevPanelScreen";
import { buildCoarseDemandGrid, filterVisibleCells } from "../../src/features/map/GridLayer";
import {
  buildDeterministicSimRun,
  INITIAL_COMMITTED_ASSIGNMENTS,
  INITIAL_REQUESTS,
  INITIAL_SHELTERS,
  INITIAL_TEAMS,
  shelterToPublic,
} from "../../src/mocks/fixtures/data";
import { queryKeys } from "../../src/state/queryClient";
import { useCurrentRequestStore, useDevScenarioStore } from "../../src/state/stores";
import { auditHitTargets } from "../../src/testing/hitTargetAudit";

function renderWithProviders(node: React.ReactElement, seedData = true): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seedData) {
    const publicShelters = INITIAL_SHELTERS.map((s) => shelterToPublic(s, "2026-12-17T14:00:00Z"));
    qc.setQueryData(queryKeys.shelters.list({}), publicShelters);
    qc.setQueryData(queryKeys.state.snapshot("demo-winterlink"), {
      snapshotVersion: 1,
      generatedAt: "2026-12-17T14:00:00Z",
      shelters: publicShelters,
      requests: INITIAL_REQUESTS.map((r) => ({
        request: r.request,
        coarseCoordinates: r.coarseCoordinates,
        possibleDuplicateIds: r.possibleDuplicateIds,
      })),
      teams: INITIAL_TEAMS,
      committedAssignments: INITIAL_COMMITTED_ASSIGNMENTS,
    });
    qc.setQueryData(queryKeys.assignments.mine(), INITIAL_COMMITTED_ASSIGNMENTS);
    qc.setQueryData(
      queryKeys.sim.run("sim-4821"),
      buildDeterministicSimRun(4821, "cold-wave-greedy-loses"),
    );
  }
  return renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: qc },
      React.createElement(AuthProvider, null, node),
    ),
  );
}

describe("Track J/K audits, offline cache, and screen rendering", () => {
  it("enforces privacy projection separation in community modules (J7)", () => {
    const communityDir = path.resolve(import.meta.dirname, "../../src/features/community");
    const files = fs
      .readdirSync(communityDir)
      .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
    for (const file of files) {
      const text = fs.readFileSync(path.join(communityDir, file), "utf8");
      expect(text).not.toContain("features/coordinator");
      expect(text).not.toContain("features/responder");
      expect(text).not.toContain("CoordinatorState");
      expect(text).not.toContain("PrivatePickupRecord");
    }
  });

  it("contains only contract-backed reason codes and no fabricated counterfactuals (F6)", () => {
    const keys = Object.keys(UNASSIGNED_REASON_COPY).sort();
    expect(keys).toEqual([
      "insufficient_capacity",
      "no_compatible_shelter",
      "no_route",
      "no_team",
      "outcompeted",
    ]);
    for (const msg of Object.values(UNASSIGNED_REASON_COPY)) {
      expect(msg).not.toMatch(/\$\{|if we had|would have saved/i);
    }
  });

  it("audits hit targets >= 48dp (J4)", () => {
    const ok = auditHitTargets([
      { id: "icon-btn", width: 40, height: 40, hitSlop: 4 },
      { id: "primary-btn", width: 200, height: 48 },
    ]);
    expect(ok).toEqual([]);

    const bad = auditHitTargets([{ id: "tiny-btn", width: 32, height: 32 }]);
    expect(bad).toHaveLength(1);
    expect(bad[0]?.id).toBe("tiny-btn");
  });

  it("computes single-line snapshot diffs on 409 refresh (F8)", () => {
    const s1 = shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:00:00Z");
    const s2 = { ...s1, availableBeds: Math.max(0, s1.availableBeds - 4) };
    const line = diffSnapshots(
      {
        snapshotVersion: 1,
        generatedAt: "2026-12-17T14:00:00Z",
        shelters: [s1],
        requests: [],
        teams: [],
        committedAssignments: [],
      },
      {
        snapshotVersion: 2,
        generatedAt: "2026-12-17T14:01:00Z",
        shelters: [s2],
        requests: [],
        teams: [],
        committedAssignments: [],
      },
    );
    expect(line).toContain("SH-KASHMERE-GATE BEDS");
  });

  it("persists public shelters cache and detects max-age expiry (I2)", async () => {
    const list = [shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:00:00Z")];
    await savePublicSheltersCache(list);
    const fresh = await loadPublicSheltersCache(30 * 60 * 1000, Date.now());
    expect(fresh?.shelters).toHaveLength(1);
    expect(fresh?.isOutdated).toBe(false);

    const stale = await loadPublicSheltersCache(1000, Date.now() + 60_000);
    expect(stale?.isOutdated).toBe(true);
  });

  it("builds coarse demand grid cells and filters by visible viewport (D8)", () => {
    const cells = buildCoarseDemandGrid(
      [
        { lat: 28.644, lng: 77.216, weight: 2 },
        { lat: 28.6445, lng: 77.2165, weight: 3 },
        { lat: 29.5, lng: 78.5, weight: 4 },
      ],
      1000,
      2,
    );
    expect(cells.length).toBe(2);
    const visible = filterVisibleCells(cells, {
      latitude: 28.644,
      longitude: 77.216,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    });
    expect(visible.length).toBe(1);
  });

  it("applies and resets dev scenario presets (C10)", () => {
    const store = useDevScenarioStore.getState();
    store.applyScenarioPreset("stale-plan");
    expect(useDevScenarioStore.getState().forcedError).toBe("409");
    store.applyScenarioPreset("gps-denied");
    expect(useDevScenarioStore.getState().gpsDenied).toBe(true);
    store.resetScenario();
    expect(useDevScenarioStore.getState().forcedError).toBe("none");
    expect(useDevScenarioStore.getState().gpsDenied).toBe(false);
  });

  it("renders all Community, Coordinator, Responder, Lab, and Dev screens cleanly (K2)", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    useCurrentRequestStore.setState({ requestId: null, hydrated: true });

    // Loading skeleton when cache empty
    expect(renderWithProviders(React.createElement(SheltersHomeScreen), false)).toContain(
      "rn-view",
    );

    // Seeded full screen renders
    expect(renderWithProviders(React.createElement(SheltersHomeScreen))).toContain(
      "BEDS AVAILABLE NEARBY",
    );
    expect(renderWithProviders(React.createElement(LocationConfirmScreen))).toContain(
      "CONFIRM LOCATION",
    );
    expect(renderWithProviders(React.createElement(RequestFormScreen))).toContain(
      "REQUEST SHELTER ASSISTANCE",
    );
    expect(renderWithProviders(React.createElement(MyStatusScreen))).toContain("NO ACTIVE REQUEST");

    expect(renderWithProviders(React.createElement(QueueScreen))).toContain(
      "AWAITING VERIFICATION",
    );
    expect(renderWithProviders(React.createElement(PlanScreen))).toContain("NO PLAN YET");
    expect(renderWithProviders(React.createElement(CoordinatorSheltersScreen))).toContain("ALL");
    expect(renderWithProviders(React.createElement(ResponderTasksScreen))).toContain(
      "PICK UP · GROUP OF",
    );
    expect(renderWithProviders(React.createElement(ResilienceLabScreen))).toContain(
      "SIMULATION · SEED 4821",
    );
    expect(renderWithProviders(React.createElement(GalleryScreen))).toContain(
      "WINTERLINK DESIGN SYSTEM GALLERY",
    );
    expect(renderWithProviders(React.createElement(DevPanelScreen))).toContain("DEV PANEL");

    warnSpy.mockRestore();
  });
});
