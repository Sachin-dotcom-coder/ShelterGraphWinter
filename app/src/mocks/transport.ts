import {
  ApiClientError,
  type ApprovalResult,
  type ApprovePlanInput,
  type CloseShelterInput,
  type CommittedAssignment,
  type CommunityRequest,
  type CoordinatorState,
  type CreatePlanInput,
  type CreateRequestInput,
  type Membership,
  type PlanningProposal,
  type PublicShelter,
  type Shelter,
  type ShelterClosureResult,
  type UpdateAssignmentInput,
  type VerifyRequestInput,
} from "@/api/client";
import type { components } from "@/api/types";
import { estimateTravelMinutes, haversineKm } from "@/lib/geo";
import { useDevScenarioStore } from "@/state/stores";
import {
  INITIAL_COMMITTED_ASSIGNMENTS,
  INITIAL_PICKUPS,
  INITIAL_REQUESTS,
  INITIAL_SHELTERS,
  INITIAL_TEAMS,
  buildDeterministicSimRun,
  buildMembership,
  shelterToPublic,
  type MockRequestRecord,
  type PrivatePickupRecord,
  type SimulationRun,
} from "./fixtures/data";

type ProposalAssignment = components["schemas"]["ProposalAssignment"];

export interface MockScenarioState {
  snapshotVersion: number;
  generatedAt: string;
  shelters: Shelter[];
  requests: MockRequestRecord[];
  pickups: Record<string, PrivatePickupRecord>;
  teams: CoordinatorState["teams"];
  committedAssignments: CommittedAssignment[];
  activePlan: PlanningProposal | null;
  idempotencyReceipts: Map<string, { payloadHash: string; result: unknown }>;
  simRuns: Map<string, SimulationRun>;
}

function createInitialState(): MockScenarioState {
  const defaultRun = buildDeterministicSimRun(4821, "cold-wave-greedy-loses");
  return {
    snapshotVersion: 1,
    generatedAt: new Date().toISOString(),
    shelters: INITIAL_SHELTERS.map((s) => ({ ...s, suitability: [...s.suitability] })),
    requests: INITIAL_REQUESTS.map((r) => ({
      ...r,
      request: { ...r.request, requirements: [...r.request.requirements] },
      coarseCoordinates: { ...r.coarseCoordinates },
      possibleDuplicateIds: [...r.possibleDuplicateIds],
    })),
    pickups: { ...INITIAL_PICKUPS },
    teams: INITIAL_TEAMS.map((t) => ({ ...t, location: { ...t.location } })),
    committedAssignments: INITIAL_COMMITTED_ASSIGNMENTS.map((a) => ({ ...a })),
    activePlan: null,
    idempotencyReceipts: new Map(),
    simRuns: new Map([[defaultRun.id, defaultRun]]),
  };
}

let db: MockScenarioState = createInitialState();
let requestSeq = 200;
let planSeq = 1;
let assignmentSeq = 200;

export function resetMockState(): void {
  db = createInitialState();
  requestSeq = 200;
  planSeq = 1;
  assignmentSeq = 200;
}

export function getMockSheltersDetailed(): Shelter[] {
  return db.shelters;
}

async function simulateNetworkAndFaults(isMutation = false): Promise<void> {
  const scenario = useDevScenarioStore.getState();
  const delay = scenario.latencyMs;
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  const fault = isMutation ? scenario.consumeNextError() : scenario.forcedError;
  if (fault === "offline") {
    throw new ApiClientError(0, "Unable to reach WinterLink.");
  }
  if (fault === "timeout") {
    throw new ApiClientError(0, "The request timed out.");
  }
  if (fault === "503") {
    throw new ApiClientError(503, "Service temporarily unavailable.", {
      code: "SERVICE_UNAVAILABLE",
      message: "Backend service unavailable. Retry shortly.",
      requestId: "MOCK-503",
      retryable: true,
    });
  }
  if (fault === "429") {
    throw new ApiClientError(429, "Too many requests.", {
      code: "RATE_LIMITED",
      message: "Rate limit exceeded. Try again in 15 seconds.",
      requestId: "MOCK-429",
      retryable: true,
    });
  }
  if (fault === "409" && isMutation) {
    throw new ApiClientError(409, "Workspace data changed. Refresh and try again.", {
      code: "STALE_PLAN",
      message: "Snapshot version conflict detected.",
      requestId: "MOCK-409",
      retryable: false,
    });
  }
}

export const mockTransport = {
  async getShelters(): Promise<PublicShelter[]> {
    await simulateNetworkAndFaults(false);
    return db.shelters.map((s) => shelterToPublic(s, db.generatedAt));
  },

  async getMembership(): Promise<Membership> {
    await simulateNetworkAndFaults(false);
    const role = useDevScenarioStore.getState().activeRole;
    return buildMembership(role);
  },

  async getCoordinatorState(): Promise<CoordinatorState> {
    await simulateNetworkAndFaults(false);
    return {
      snapshotVersion: db.snapshotVersion,
      generatedAt: db.generatedAt,
      shelters: db.shelters.map((s) => shelterToPublic(s, db.generatedAt)),
      requests: db.requests.map((r) => ({
        request: r.request,
        coarseCoordinates: r.coarseCoordinates,
        possibleDuplicateIds: r.possibleDuplicateIds,
      })),
      teams: db.teams,
      committedAssignments: db.committedAssignments,
    };
  },

  async getRequest(id: string): Promise<CommunityRequest> {
    await simulateNetworkAndFaults(false);
    const found = db.requests.find((r) => r.request.id === id);
    if (!found) {
      throw new ApiClientError(404, "Request not found.", {
        code: "NOT_FOUND",
        message: "Request expired or not found.",
        requestId: "MOCK-404",
        retryable: false,
      });
    }
    return found.request;
  },

  async getRequestPickup(id: string): Promise<PrivatePickupRecord | null> {
    await simulateNetworkAndFaults(false);
    return db.pickups[id] ?? null;
  },

  async createRequest(
    input: CreateRequestInput,
    idempotencyKey: string,
  ): Promise<CommunityRequest> {
    await simulateNetworkAndFaults(true);
    const payloadHash = JSON.stringify(input);
    const existing = db.idempotencyReceipts.get(`createRequest:${idempotencyKey}`);
    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new ApiClientError(409, "Idempotency-Key reused with different input.", {
          code: "IDEMPOTENCY_CONFLICT",
          message: "Idempotency-Key reused with different input.",
          requestId: "MOCK-409-IDEMP",
          retryable: false,
        });
      }
      return existing.result as CommunityRequest;
    }

    requestSeq += 1;
    const id = `req-${requestSeq}`;
    const createdAt = new Date().toISOString();
    const record: CommunityRequest = {
      id,
      source: input.source,
      groupSize: input.groupSize,
      requirements: [...input.requirements],
      status: "PENDING_VERIFICATION",
      createdAt,
      version: 1,
    };

    const transportPreference =
      input.source === "SELF" ? (input.transportPreference ?? "ASSISTED") : "ASSISTED";

    db.requests.unshift({
      request: record,
      coarseCoordinates: input.coarseCoordinates,
      possibleDuplicateIds: [],
      transportPreference,
    });

    if (input.source === "SELF" && input.pickup) {
      db.pickups[id] = {
        requestId: id,
        preciseCoordinates: input.pickup.preciseCoordinates,
        accuracyMeters: input.pickup.accuracyMeters,
        capturedAt: input.pickup.capturedAt,
        consentAt: input.pickup.consentAt,
      };
    }

    db.snapshotVersion += 1;
    db.generatedAt = createdAt;
    db.idempotencyReceipts.set(`createRequest:${idempotencyKey}`, {
      payloadHash,
      result: record,
    });
    return record;
  },

  async verifyRequest(
    id: string,
    input: VerifyRequestInput,
    idempotencyKey: string,
  ): Promise<CommunityRequest> {
    await simulateNetworkAndFaults(true);
    const receiptKey = `verify:${id}:${idempotencyKey}`;
    const payloadHash = JSON.stringify(input);
    const existing = db.idempotencyReceipts.get(receiptKey);
    if (existing && existing.payloadHash === payloadHash) {
      return existing.result as CommunityRequest;
    }

    const row = db.requests.find((r) => r.request.id === id);
    if (!row) {
      throw new ApiClientError(404, "Request not found.");
    }
    if (row.request.version !== input.expectedVersion) {
      throw new ApiClientError(409, "Request version changed. Refresh queue.", {
        code: "VERSION_CONFLICT",
        message: "Request was updated by another coordinator.",
        requestId: "MOCK-409-VERIFY",
        retryable: false,
      });
    }
    row.request = {
      ...row.request,
      status: "VERIFIED",
      urgency: input.urgency,
      approvedMode: input.approvedMode,
      version: row.request.version + 1,
    };
    db.snapshotVersion += 1;
    db.generatedAt = new Date().toISOString();
    db.idempotencyReceipts.set(receiptKey, { payloadHash, result: row.request });
    return row.request;
  },

  async createPlan(input: CreatePlanInput, idempotencyKey: string): Promise<PlanningProposal> {
    await simulateNetworkAndFaults(true);
    const receiptKey = `plan:${idempotencyKey}`;
    const existing = db.idempotencyReceipts.get(receiptKey);
    if (existing) {
      return existing.result as PlanningProposal;
    }

    planSeq += 1;
    const solver = input.solver ?? "cpsat";
    const verified = db.requests.filter((r) => r.request.status === "VERIFIED");
    const openShelters = db.shelters.filter((s) => s.status === "open");
    const remainingBeds = new Map<string, number>();
    for (const s of openShelters) {
      remainingBeds.set(s.id, Math.max(0, s.capacity - s.occupied - s.reserved));
    }

    const availableTeams = db.teams.filter((t) => t.availability === "AVAILABLE");
    let teamIdx = 0;

    const assignments: ProposalAssignment[] = [];
    const unassigned: PlanningProposal["unassigned"] = [];
    let totalTravel = 0;
    let weightedUnmatched = 0;

    const sortedVerified = [...verified].sort(
      (a, b) => (b.request.urgency ?? 1) - (a.request.urgency ?? 1),
    );

    for (const item of sortedVerified) {
      const req = item.request;
      const rejected: {
        shelterId: string;
        reason: PlanningProposal["unassigned"][number]["reason"];
      }[] = [];
      let chosenShelter: Shelter | null = null;
      let chosenMinutes = 0;

      const candidates = [...openShelters].sort((a, b) => {
        const dA = haversineKm(item.coarseCoordinates, { lat: a.lat, lng: a.lng });
        const dB = haversineKm(item.coarseCoordinates, { lat: b.lat, lng: b.lng });
        return dA - dB;
      });

      for (const shelter of candidates) {
        const free = remainingBeds.get(shelter.id) ?? 0;
        const compat = req.requirements.every((r) => shelter.suitability.includes(r));
        if (!compat) {
          rejected.push({ shelterId: shelter.id, reason: "no_compatible_shelter" });
          continue;
        }
        if (free < req.groupSize) {
          rejected.push({ shelterId: shelter.id, reason: "insufficient_capacity" });
          continue;
        }
        if (!chosenShelter) {
          chosenShelter = shelter;
          const km = haversineKm(item.coarseCoordinates, { lat: shelter.lat, lng: shelter.lng });
          chosenMinutes = estimateTravelMinutes(km);
        }
      }

      if (!chosenShelter) {
        const reason = rejected.some((r) => r.reason === "insufficient_capacity")
          ? "insufficient_capacity"
          : "no_compatible_shelter";
        unassigned.push({ requestId: req.id, reason });
        weightedUnmatched += req.groupSize * (req.urgency ?? 2);
        continue;
      }

      const freeBefore = remainingBeds.get(chosenShelter.id) ?? 0;
      const mode = req.approvedMode ?? "ASSISTED";
      let assignedTeamId: string | null = null;
      if (mode === "ASSISTED") {
        const candidateTeam = availableTeams.slice(teamIdx).find((t) => t.seats >= req.groupSize);
        if (!candidateTeam) {
          unassigned.push({ requestId: req.id, reason: "no_team" });
          weightedUnmatched += req.groupSize * (req.urgency ?? 2);
          continue;
        }
        assignedTeamId = candidateTeam.id;
        teamIdx += 1;
      }

      remainingBeds.set(chosenShelter.id, freeBefore - req.groupSize);
      totalTravel += chosenMinutes;
      assignmentSeq += 1;
      const proposalItem: ProposalAssignment =
        mode === "ASSISTED" && assignedTeamId
          ? {
              id: `candidate-${assignmentSeq}`,
              requestId: req.id,
              shelterId: chosenShelter.id,
              mode: "ASSISTED",
              teamId: assignedTeamId,
              explanation: {
                travelMinutes: chosenMinutes,
                freeBedsBefore: freeBefore,
                urgency: req.urgency ?? 3,
                rejected,
              },
            }
          : {
              id: `candidate-${assignmentSeq}`,
              requestId: req.id,
              shelterId: chosenShelter.id,
              mode: "SELF_TRAVEL",
              teamId: null,
              explanation: {
                travelMinutes: chosenMinutes,
                freeBedsBefore: freeBefore,
                urgency: req.urgency ?? 3,
                rejected,
              },
            };
      assignments.push(proposalItem);
    }

    const plan: PlanningProposal = {
      id: `mock-plan-${planSeq}`,
      snapshotVersion: db.snapshotVersion,
      version: 1,
      status: "PROPOSED",
      assignments,
      unassigned,
      solver,
      solverStatus: solver === "cpsat" ? "OPTIMAL" : "FEASIBLE",
      runtimeMs: solver === "cpsat" ? 18 : 2,
      costBreakdown: {
        weightedUnmatchedPeople: weightedUnmatched,
        travelMinutes: totalTravel,
        churn: 0,
      },
      routeSources: ["amazon_location", "distance_fallback"],
    };

    db.activePlan = plan;
    db.idempotencyReceipts.set(receiptKey, { payloadHash: "plan", result: plan });
    return plan;
  },

  async approvePlan(
    planId: string,
    input: ApprovePlanInput,
    idempotencyKey: string,
  ): Promise<ApprovalResult> {
    await simulateNetworkAndFaults(true);
    const receiptKey = `approve:${planId}:${idempotencyKey}`;
    const payloadHash = JSON.stringify(input);
    const existing = db.idempotencyReceipts.get(receiptKey);
    if (existing && existing.payloadHash === payloadHash) {
      return existing.result as ApprovalResult;
    }

    const plan = db.activePlan;
    if (!plan || plan.id !== planId) {
      throw new ApiClientError(404, "Plan not found.");
    }
    if (
      plan.snapshotVersion !== db.snapshotVersion ||
      input.snapshotVersion !== db.snapshotVersion ||
      input.expectedPlanVersion !== plan.version
    ) {
      throw new ApiClientError(409, "Plan is stale — operational data changed.", {
        code: "STALE_PLAN",
        message: "Generate a fresh plan before approving.",
        requestId: "MOCK-409-PLAN",
        retryable: false,
      });
    }

    const candidateId = input.assignmentIds[0];
    const candidate = plan.assignments.find((a) => a.id === candidateId);
    if (!candidate) {
      throw new ApiClientError(404, "Candidate assignment not found in plan.");
    }
    const reqRecord = db.requests.find((r) => r.request.id === candidate.requestId);
    const shelter = db.shelters.find((s) => s.id === candidate.shelterId);
    if (!reqRecord || !shelter || shelter.status !== "open") {
      throw new ApiClientError(409, "Shelter is no longer open for reservations.", {
        code: "SHELTER_UNAVAILABLE",
        message: "Shelter status changed.",
        requestId: "MOCK-409-SHELTER",
        retryable: false,
      });
    }

    const free = shelter.capacity - shelter.occupied - shelter.reserved;
    if (free < reqRecord.request.groupSize) {
      throw new ApiClientError(409, "Insufficient beds remaining at shelter.", {
        code: "INSUFFICIENT_CAPACITY",
        message: "Re-optimize against updated shelter capacity.",
        requestId: "MOCK-409-CAP",
        retryable: false,
      });
    }

    shelter.reserved += reqRecord.request.groupSize;
    shelter.version += 1;

    reqRecord.request = {
      ...reqRecord.request,
      status: "RESERVED",
      version: reqRecord.request.version + 1,
    };

    if (candidate.teamId) {
      const team = db.teams.find((t) => t.id === candidate.teamId);
      if (team) {
        team.availability = "BUSY";
        team.version += 1;
      }
    }

    assignmentSeq += 1;
    const committedId = `asg-committed-${assignmentSeq}`;
    const committed: CommittedAssignment =
      candidate.mode === "ASSISTED" && candidate.teamId
        ? {
            id: committedId,
            planId: plan.id,
            requestId: candidate.requestId,
            shelterId: candidate.shelterId,
            mode: "ASSISTED",
            teamId: candidate.teamId,
            groupSize: reqRecord.request.groupSize,
            status: "RESERVED",
            version: 1,
          }
        : {
            id: committedId,
            planId: plan.id,
            requestId: candidate.requestId,
            shelterId: candidate.shelterId,
            mode: "SELF_TRAVEL",
            teamId: null,
            groupSize: reqRecord.request.groupSize,
            status: "RESERVED",
            version: 1,
          };

    db.committedAssignments.unshift(committed);
    db.snapshotVersion += 1;
    db.generatedAt = new Date().toISOString();

    const remainingProposals = plan.assignments.filter((a) => a.id !== candidateId);
    const nextPlanStatus = remainingProposals.length === 0 ? "APPROVED" : "PARTIALLY_APPROVED";
    db.activePlan = {
      ...plan,
      version: plan.version + 1,
      status: nextPlanStatus,
      assignments: remainingProposals,
    };

    const result: ApprovalResult = {
      planId: plan.id,
      planVersion: db.activePlan.version,
      status: nextPlanStatus,
      committedAssignmentIds: [committedId],
      workspaceRevision: db.snapshotVersion,
    };

    db.idempotencyReceipts.set(receiptKey, { payloadHash, result });
    return result;
  },

  async getMyAssignments(): Promise<CommittedAssignment[]> {
    await simulateNetworkAndFaults(false);
    return db.committedAssignments.filter((a) => a.mode === "ASSISTED");
  },

  async updateAssignment(
    id: string,
    input: UpdateAssignmentInput,
    idempotencyKey: string,
  ): Promise<CommittedAssignment> {
    await simulateNetworkAndFaults(true);
    const receiptKey = `asg:${id}:${idempotencyKey}`;
    const payloadHash = JSON.stringify(input);
    const existing = db.idempotencyReceipts.get(receiptKey);
    if (existing && existing.payloadHash === payloadHash) {
      return existing.result as CommittedAssignment;
    }

    const idx = db.committedAssignments.findIndex((a) => a.id === id);
    if (idx === -1) {
      throw new ApiClientError(404, "Assignment not found.");
    }
    const current = db.committedAssignments[idx]!;
    if (current.version !== input.expectedVersion) {
      throw new ApiClientError(409, "Assignment changed — refresh required.", {
        code: "VERSION_CONFLICT",
        message: "Assignment state was updated concurrently.",
        requestId: "MOCK-409-ASG",
        retryable: false,
      });
    }

    const shelter = db.shelters.find((s) => s.id === current.shelterId);
    const reqRecord = db.requests.find((r) => r.request.id === current.requestId);

    if (input.status === "ADMITTED" && shelter) {
      shelter.reserved = Math.max(0, shelter.reserved - current.groupSize);
      shelter.occupied += current.groupSize;
      shelter.version += 1;
      if (current.teamId) {
        const team = db.teams.find((t) => t.id === current.teamId);
        if (team) {
          team.availability = "AVAILABLE";
          team.version += 1;
        }
      }
    } else if (input.status === "CANCELLED" && shelter) {
      if (current.status === "RESERVED" || current.status === "NEEDS_REVIEW") {
        shelter.reserved = Math.max(0, shelter.reserved - current.groupSize);
        shelter.version += 1;
      }
      if (current.teamId) {
        const team = db.teams.find((t) => t.id === current.teamId);
        if (team) {
          team.availability = "AVAILABLE";
          team.version += 1;
        }
      }
    }

    if (reqRecord) {
      reqRecord.request = {
        ...reqRecord.request,
        status: input.status,
        version: reqRecord.request.version + 1,
      };
    }

    const updated: CommittedAssignment = {
      ...current,
      status: input.status,
      version: current.version + 1,
    };
    db.committedAssignments[idx] = updated;
    db.snapshotVersion += 1;
    db.generatedAt = new Date().toISOString();
    db.idempotencyReceipts.set(receiptKey, { payloadHash, result: updated });
    return updated;
  },

  async closeShelter(
    id: string,
    input: CloseShelterInput,
    idempotencyKey: string,
  ): Promise<ShelterClosureResult> {
    await simulateNetworkAndFaults(true);
    const receiptKey = `close:${id}:${idempotencyKey}`;
    const payloadHash = JSON.stringify(input);
    const existing = db.idempotencyReceipts.get(receiptKey);
    if (existing && existing.payloadHash === payloadHash) {
      return existing.result as ShelterClosureResult;
    }

    const shelter = db.shelters.find((s) => s.id === id);
    if (!shelter) {
      throw new ApiClientError(404, "Shelter not found.");
    }
    if (shelter.version !== input.expectedVersion) {
      throw new ApiClientError(409, "Shelter version changed. Refresh first.", {
        code: "VERSION_CONFLICT",
        message: "Shelter state updated concurrently.",
        requestId: "MOCK-409-CLOSE",
        retryable: false,
      });
    }

    shelter.status = "closed";
    shelter.version += 1;

    const affectedIds: string[] = [];
    db.committedAssignments = db.committedAssignments.map((asg) => {
      if (asg.shelterId === id && (asg.status === "RESERVED" || asg.status === "PICKED_UP")) {
        affectedIds.push(asg.id);
        return {
          ...asg,
          previousStatus: asg.status,
          status: "NEEDS_REVIEW",
          version: asg.version + 1,
        };
      }
      return asg;
    });

    if (db.activePlan && db.activePlan.status === "PROPOSED") {
      db.activePlan = {
        ...db.activePlan,
        status: "STALE",
        version: db.activePlan.version + 1,
      };
    }

    db.snapshotVersion += 1;
    db.generatedAt = new Date().toISOString();

    const result: ShelterClosureResult = {
      shelterId: id,
      status: "CLOSED",
      version: shelter.version,
      workspaceRevision: db.snapshotVersion,
      affectedAssignmentIds: affectedIds,
    };
    db.idempotencyReceipts.set(receiptKey, { payloadHash, result });
    return result;
  },

  async createSimulationRun(params: {
    seed: number;
    scenarioId: string;
    parentRunId?: string;
    branchFromT?: number;
  }): Promise<SimulationRun> {
    await simulateNetworkAndFaults(false);
    const run = buildDeterministicSimRun(
      params.seed,
      params.scenarioId,
      params.parentRunId,
      params.branchFromT,
    );
    db.simRuns.set(run.id, run);
    return run;
  },

  async getSimulationRun(id: string): Promise<SimulationRun> {
    await simulateNetworkAndFaults(false);
    const existing = db.simRuns.get(id);
    if (existing) return existing;
    const created = buildDeterministicSimRun(4821, "cold-wave-greedy-loses");
    db.simRuns.set(id, created);
    return created;
  },
};
