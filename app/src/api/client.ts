import type { components } from "./types";

export type Shelter = components["schemas"]["Shelter"];
export type Request = components["schemas"]["Request"];
export type CommunityRequest = components["schemas"]["CommunityRequest"];
export type Team = components["schemas"]["Team"];
export type TravelMatrix = components["schemas"]["TravelMatrix"];
export type Assignment = components["schemas"]["Assignment"];
export type Snapshot = components["schemas"]["Snapshot"];
export type CoordinatorState = components["schemas"]["CoordinatorState"];
export type Plan = components["schemas"]["Plan"];
export type PlanningProposal = components["schemas"]["PlanningProposal"];
export type ApprovalResult = components["schemas"]["ApprovalResult"];
export type CommittedAssignment = components["schemas"]["CommittedAssignment"];
export type ShelterClosureResult = components["schemas"]["ShelterClosureResult"];
export type ApiError = components["schemas"]["Error"] | components["schemas"]["CommunityError"];
export type CreateRequestInput = components["schemas"]["CreateRequestInput"];
export type CreatePlanInput = components["schemas"]["CreatePlanInput"];
export type ApprovePlanInput = components["schemas"]["ApprovePlanInput"];
export type UpdateAssignmentInput = components["schemas"]["UpdateAssignmentInput"];
export type CloseShelterInput = components["schemas"]["CloseShelterInput"];

type MutationContext = { accessToken: string; idempotencyKey: string };

function mutationHeaders({ accessToken, idempotencyKey }: MutationContext) {
  return { Authorization: `Bearer ${accessToken}`, "Idempotency-Key": idempotencyKey };
}

const envUrl = process.env.EXPO_PUBLIC_API_URL;

export const DEFAULT_API_URL = (envUrl ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiClientError extends Error {
  status: number;
  payload?: ApiError;

  constructor(status: number, message: string, payload?: ApiError) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
  }
}

export function createApiClient(baseUrl: string = DEFAULT_API_URL, fetchFn: typeof fetch = fetch) {
  const normalizedBase = baseUrl.replace(/\/+$/, "");

  async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetchFn(`${normalizedBase}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
    if (!res.ok) {
      let errorPayload: ApiError | undefined;
      try {
        errorPayload = (await res.json()) as ApiError;
      } catch {
        errorPayload = undefined;
      }
      throw new ApiClientError(
        res.status,
        errorPayload?.message ?? `HTTP ${res.status} calling ${path}`,
        errorPayload,
      );
    }
    return (await res.json()) as T;
  }

  return {
    getState: (scenario?: "sample" | "greedy_loses") =>
      requestJson<Snapshot>(scenario ? `/state?scenario=${scenario}` : "/state"),
    getCoordinatorState: (accessToken: string) =>
      requestJson<CoordinatorState>("/state", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    createRequest: (body: CreateRequestInput, context: MutationContext) =>
      requestJson<CommunityRequest>("/requests", {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    createPlan: (body: CreatePlanInput, context: MutationContext) =>
      requestJson<PlanningProposal>("/plans", {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    approvePlan: (id: string, body: ApprovePlanInput, context: MutationContext) =>
      requestJson<ApprovalResult>(`/plans/${encodeURIComponent(id)}/approve`, {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    getMyAssignments: (accessToken: string) =>
      requestJson<CommittedAssignment[]>("/assignments/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    updateAssignment: (id: string, body: UpdateAssignmentInput, context: MutationContext) =>
      requestJson<CommittedAssignment>(`/assignments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    closeShelter: (id: string, body: CloseShelterInput, context: MutationContext) =>
      requestJson<ShelterClosureResult>(`/shelters/${encodeURIComponent(id)}/closure`, {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
  };
}

export const apiClient = createApiClient();
