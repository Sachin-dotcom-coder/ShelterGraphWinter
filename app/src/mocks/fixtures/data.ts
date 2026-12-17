import type {
  CommittedAssignment,
  CommunityRequest,
  CoordinatorState,
  Membership,
  Plan,
  PublicShelter,
  Shelter,
} from "@/api/client";
import type { LatLng } from "@/lib/geo";

export interface PrivatePickupRecord {
  requestId: string;
  preciseCoordinates: LatLng;
  accuracyMeters?: number;
  capturedAt: string;
  consentAt: string;
}

export interface SimulationEvent {
  seq: number;
  t: number; // seconds from T0
  timestampLabel: string;
  type: "INITIAL" | "DEMAND_SURGE" | "SHELTER_CLOSED" | "TEAM_UNAVAILABLE";
  title: string;
  detail: string;
}

export interface SimulationComparisonMetrics {
  weightedUnmatchedPeople: number;
  peoplePlaced: number;
  travelMinutes: number;
  reassignmentChurn: number;
  runtimeMs: number;
  hardViolations: number;
}

export interface SimulationSnapshot {
  t: number;
  timestampLabel: string;
  shelters: Shelter[];
  requests: {
    id: string;
    lat: number;
    lng: number;
    groupSize: number;
    urgency: number;
    requirements: string[];
    assignedShelterId: string | null;
    teamId: string | null;
  }[];
  teams: { id: string; lat: number; lng: number; seats: number; available: boolean }[];
  greedyMetrics: SimulationComparisonMetrics;
  optimizedMetrics: SimulationComparisonMetrics;
  greedyPlan: Plan;
  optimizedPlan: Plan;
}

export interface SimulationRun {
  id: string;
  seed: number;
  scenarioId: string;
  parentRunId?: string;
  branchFromT?: number;
  events: SimulationEvent[];
  snapshots: SimulationSnapshot[];
}

export const INITIAL_SHELTERS: Shelter[] = [
  {
    id: "sh-kashmere-gate",
    name: "Kashmere Gate Night Shelter",
    lat: 28.6675,
    lng: 77.2283,
    capacity: 40,
    occupied: 22,
    reserved: 6,
    suitability: ["general", "family"],
    status: "open",
    version: 1,
  },
  {
    id: "sh-sarai-kale-khan",
    name: "Sarai Kale Khan Women & Medical",
    lat: 28.5892,
    lng: 77.2569,
    capacity: 24,
    occupied: 10,
    reserved: 2,
    suitability: ["women", "medical", "general"],
    status: "open",
    version: 1,
  },
  {
    id: "sh-lodhi-road",
    name: "Lodhi Road Accessible Hall",
    lat: 28.5918,
    lng: 77.2273,
    capacity: 30,
    occupied: 16,
    reserved: 0,
    suitability: ["general", "elderly", "family"],
    status: "open",
    version: 1,
  },
  {
    id: "sh-yamuna-pushta",
    name: "Yamuna Pushta Rapid Camp",
    lat: 28.6442,
    lng: 77.2465,
    capacity: 20,
    occupied: 18,
    reserved: 0,
    suitability: ["general"],
    status: "open",
    version: 1,
  },
  {
    id: "sh-anand-vihar",
    name: "Anand Vihar Elderly Shelter",
    lat: 28.6469,
    lng: 77.316,
    capacity: 15,
    occupied: 15,
    reserved: 0,
    suitability: ["elderly", "general"],
    status: "closed",
    version: 2,
  },
];

export interface MockRequestRecord {
  request: CommunityRequest;
  coarseCoordinates: LatLng;
  possibleDuplicateIds: string[];
  transportPreference: "ASSISTED" | "SELF_TRAVEL";
  coordinatorNote?: string;
}

export const INITIAL_REQUESTS: MockRequestRecord[] = [
  {
    request: {
      id: "req-101",
      source: "SELF",
      groupSize: 4,
      requirements: ["family"],
      status: "PENDING_VERIFICATION",
      createdAt: "2026-12-17T20:40:00Z",
      version: 1,
    },
    coarseCoordinates: { lat: 28.65, lng: 77.22 },
    possibleDuplicateIds: [],
    transportPreference: "ASSISTED",
  },
  {
    request: {
      id: "req-102",
      source: "COMMUNITY",
      groupSize: 2,
      requirements: ["women", "medical"],
      status: "PENDING_VERIFICATION",
      createdAt: "2026-12-17T20:45:00Z",
      version: 1,
    },
    coarseCoordinates: { lat: 28.6, lng: 77.24 },
    possibleDuplicateIds: ["req-105"],
    transportPreference: "ASSISTED",
  },
  {
    request: {
      id: "req-103",
      source: "SELF",
      groupSize: 3,
      requirements: ["general"],
      status: "VERIFIED",
      createdAt: "2026-12-17T20:50:00Z",
      version: 2,
      urgency: 4,
      approvedMode: "ASSISTED",
    },
    coarseCoordinates: { lat: 28.63, lng: 77.28 },
    possibleDuplicateIds: [],
    transportPreference: "ASSISTED",
  },
  {
    request: {
      id: "req-104",
      source: "SELF",
      groupSize: 2,
      requirements: ["elderly"],
      status: "RESERVED",
      createdAt: "2026-12-17T20:30:00Z",
      version: 3,
      urgency: 5,
      approvedMode: "ASSISTED",
    },
    coarseCoordinates: { lat: 28.61, lng: 77.23 },
    possibleDuplicateIds: [],
    transportPreference: "ASSISTED",
  },
  {
    request: {
      id: "req-105",
      source: "COMMUNITY",
      groupSize: 2,
      requirements: ["women"],
      status: "PENDING_VERIFICATION",
      createdAt: "2026-12-17T20:48:00Z",
      version: 1,
    },
    coarseCoordinates: { lat: 28.6, lng: 77.24 },
    possibleDuplicateIds: ["req-102"],
    transportPreference: "ASSISTED",
  },
];

export const INITIAL_PICKUPS: Record<string, PrivatePickupRecord> = {
  "req-101": {
    requestId: "req-101",
    preciseCoordinates: { lat: 28.6514, lng: 77.2212 },
    accuracyMeters: 16,
    capturedAt: "2026-12-17T20:39:40Z",
    consentAt: "2026-12-17T20:39:55Z",
  },
  "req-104": {
    requestId: "req-104",
    preciseCoordinates: { lat: 28.6126, lng: 77.2295 },
    accuracyMeters: 12,
    capturedAt: "2026-12-17T20:29:30Z",
    consentAt: "2026-12-17T20:29:50Z",
  },
};

export const INITIAL_TEAMS: CoordinatorState["teams"] = [
  {
    id: "team-north-1",
    seats: 6,
    availability: "AVAILABLE",
    location: { lat: 28.658, lng: 77.215 },
    version: 1,
  },
  {
    id: "team-south-1",
    seats: 4,
    availability: "BUSY",
    location: { lat: 28.595, lng: 77.235 },
    version: 1,
  },
  {
    id: "team-central-2",
    seats: 5,
    availability: "AVAILABLE",
    location: { lat: 28.625, lng: 77.225 },
    version: 1,
  },
];

export const INITIAL_COMMITTED_ASSIGNMENTS: CommittedAssignment[] = [
  {
    id: "asg-committed-104",
    planId: "plan-seed-0",
    requestId: "req-104",
    shelterId: "sh-lodhi-road",
    mode: "ASSISTED",
    teamId: "team-south-1",
    groupSize: 2,
    status: "RESERVED",
    version: 1,
  },
];

export const DEMO_ROUTE_POLYLINES: Record<string, LatLng[]> = {
  "req-104->sh-lodhi-road": [
    { lat: 28.6126, lng: 77.2295 },
    { lat: 28.605, lng: 77.2285 },
    { lat: 28.5985, lng: 77.2279 },
    { lat: 28.5918, lng: 77.2273 },
  ],
  "req-103->sh-kashmere-gate": [
    { lat: 28.63, lng: 77.28 },
    { lat: 28.648, lng: 77.262 },
    { lat: 28.661, lng: 77.241 },
    { lat: 28.6675, lng: 77.2283 },
  ],
  "req-101->sh-kashmere-gate": [
    { lat: 28.6514, lng: 77.2212 },
    { lat: 28.66, lng: 77.224 },
    { lat: 28.6675, lng: 77.2283 },
  ],
};

export function shelterToPublic(shelter: Shelter, updatedAt: string): PublicShelter {
  const availableBeds =
    shelter.status === "closed"
      ? 0
      : Math.max(0, shelter.capacity - shelter.occupied - shelter.reserved);
  return {
    id: shelter.id,
    name: shelter.name,
    coordinates: { lat: shelter.lat, lng: shelter.lng },
    status: shelter.status === "closed" ? "CLOSED" : "OPEN",
    suitability: shelter.suitability,
    availableBeds,
    updatedAt,
  };
}

export function buildMembership(role: Membership["role"]): Membership {
  return {
    id: `synthetic-${role.toLowerCase()}`,
    workspaceId: "demo-winterlink",
    role,
  };
}

export function buildDeterministicSimRun(
  seed = 4821,
  scenarioId = "cold-wave-greedy-loses",
  parentRunId?: string,
  branchFromT?: number,
): SimulationRun {
  const runId = parentRunId
    ? `sim-${seed}-branch-${branchFromT ?? 0}`
    : `sim-${seed}-${scenarioId}`;

  const events: SimulationEvent[] = [
    {
      seq: 1,
      t: 0,
      timestampLabel: "T+00:00",
      type: "INITIAL",
      title: "SCENARIO BASELINE INITIALIZED",
      detail: "2 OPEN SHELTERS · 2 REQUESTS · SEED " + seed,
    },
    {
      seq: 2,
      t: 25,
      timestampLabel: "T+00:25",
      type: "DEMAND_SURGE",
      title: "DEMAND SURGE +6 PEOPLE",
      detail: "WOMEN & MEDICAL REQUEST ARRIVES NEAR SECTOR A",
    },
    {
      seq: 3,
      t: 52,
      timestampLabel: "T+00:52",
      type: "SHELTER_CLOSED",
      title: "SHELTER SH-02 CLOSED",
      detail: "HEATING FAILURE · UNCOMMITTED BEDS RE-ROUTED",
    },
    {
      seq: 4,
      t: 78,
      timestampLabel: "T+01:18",
      type: "TEAM_UNAVAILABLE",
      title: "TEAM T-03 UNAVAILABLE",
      detail: "VEHICLE CHAINED TO EXISTING PICKUP",
    },
  ];

  const baseShelters: Shelter[] = [
    {
      id: "shelter-A",
      name: "Shelter A (General + Women)",
      lat: 28.6448,
      lng: 77.2167,
      capacity: 6,
      occupied: 0,
      reserved: 0,
      suitability: ["general", "women"],
      status: "open",
      version: 1,
    },
    {
      id: "shelter-B",
      name: "Shelter B (General Only)",
      lat: 28.6304,
      lng: 77.2177,
      capacity: 6,
      occupied: 0,
      reserved: 0,
      suitability: ["general"],
      status: "open",
      version: 1,
    },
  ];

  const greedyPlanBase: Plan = {
    id: `plan-greedy-${seed}`,
    snapshotVersion: 1,
    assignments: [
      {
        id: "asg-greedy-1",
        requestId: "request-1",
        shelterId: "shelter-A",
        teamId: "team-1",
        stage: "proposed",
        version: 1,
      },
    ],
    unassigned: [{ requestId: "request-2", reason: "outcompeted" }],
    costBreakdown: { weightedUnmatchedPeople: 8, travelMinutes: 9, churn: 0 },
    solverStatus: "feasible",
    solver: "greedy",
    runtimeMs: 1,
  };

  const optPlanBase: Plan = {
    id: `plan-opt-${seed}`,
    snapshotVersion: 1,
    assignments: [
      {
        id: "asg-opt-1",
        requestId: "request-1",
        shelterId: "shelter-B",
        teamId: "team-1",
        stage: "proposed",
        version: 1,
      },
      {
        id: "asg-opt-2",
        requestId: "request-2",
        shelterId: "shelter-A",
        teamId: null,
        stage: "proposed",
        version: 1,
      },
    ],
    unassigned: [],
    costBreakdown: { weightedUnmatchedPeople: 0, travelMinutes: 29, churn: 0 },
    solverStatus: "optimal",
    solver: "cpsat",
    runtimeMs: 4,
  };

  const snapshots: SimulationSnapshot[] = events.map((ev, idx) => {
    const surgeFactor = idx >= 1 ? 1 : 0;
    const closedB = idx >= 2;
    return {
      t: ev.t,
      timestampLabel: ev.timestampLabel,
      shelters: baseShelters.map((s) =>
        closedB && s.id === "shelter-B"
          ? { ...s, status: "closed", version: 2 }
          : { ...s, reserved: idx >= 1 ? 2 : 0 },
      ),
      requests: [
        {
          id: "request-1",
          lat: 28.642,
          lng: 77.217,
          groupSize: 2 + surgeFactor,
          urgency: 5,
          requirements: ["general"],
          assignedShelterId: closedB ? "shelter-A" : "shelter-B",
          teamId: idx >= 3 ? null : "team-1",
        },
        {
          id: "request-2",
          lat: 28.638,
          lng: 77.219,
          groupSize: 2,
          urgency: 4,
          requirements: ["women"],
          assignedShelterId: "shelter-A",
          teamId: null,
        },
      ],
      teams: [
        {
          id: "team-1",
          lat: 28.64,
          lng: 77.215,
          seats: 4,
          available: idx < 3,
        },
      ],
      greedyMetrics: {
        weightedUnmatchedPeople: 8 + idx * 4,
        peoplePlaced: closedB ? 2 : 4,
        travelMinutes: 9 + idx * 5,
        reassignmentChurn: idx >= 2 ? 2 : 0,
        runtimeMs: 1,
        hardViolations: 0,
      },
      optimizedMetrics: {
        weightedUnmatchedPeople: closedB ? 4 : 0,
        peoplePlaced: closedB ? 4 : 6,
        travelMinutes: 24 + idx * 4,
        reassignmentChurn: idx >= 2 ? 1 : 0,
        runtimeMs: 4 + idx,
        hardViolations: 0,
      },
      greedyPlan: greedyPlanBase,
      optimizedPlan: optPlanBase,
    };
  });

  return {
    id: runId,
    seed,
    scenarioId,
    parentRunId,
    branchFromT,
    events,
    snapshots,
  };
}
