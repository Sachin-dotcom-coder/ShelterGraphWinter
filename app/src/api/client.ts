import type { components } from "./types";

export type Shelter = components["schemas"]["Shelter"];
export type Request = components["schemas"]["Request"];
export type CommunityRequest = components["schemas"]["CommunityRequest"];
export type Team = components["schemas"]["Team"];
export type TravelMatrix = components["schemas"]["TravelMatrix"];
export type Assignment = components["schemas"]["Assignment"];
export type Snapshot = components["schemas"]["Snapshot"];
export type Plan = components["schemas"]["Plan"];
export type ApiError = components["schemas"]["Error"] | components["schemas"]["CommunityError"];
export type CreateRequestInput = components["schemas"]["CreateRequestInput"];
export type CreatePlanInput = components["schemas"]["CreatePlanInput"];
export type ApprovePlanInput = components["schemas"]["ApprovePlanInput"];
export type UpdateAssignmentInput = components["schemas"]["UpdateAssignmentInput"];
export type CloseShelterInput = components["schemas"]["CloseShelterInput"];

const envUrl =
  typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL
    ? String(process.env.EXPO_PUBLIC_API_URL)
    : undefined;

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
    createRequest: (
      body: CreateRequestInput,
      { accessToken, idempotencyKey }: { accessToken: string; idempotencyKey: string },
    ) =>
      requestJson<CommunityRequest>("/requests", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(body),
      }),
    createPlan: (body: CreatePlanInput = {}) =>
      requestJson<Plan>("/plans", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    approvePlan: (id: string, body: ApprovePlanInput = {}) =>
      requestJson<Plan>(`/plans/${encodeURIComponent(id)}/approve`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateAssignment: (id: string, body: UpdateAssignmentInput) =>
      requestJson<Assignment>(`/assignments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    closeShelter: (id: string, body: CloseShelterInput = {}) =>
      requestJson<Plan>(`/shelters/${encodeURIComponent(id)}/closure`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
  };
}

export const apiClient = createApiClient();
