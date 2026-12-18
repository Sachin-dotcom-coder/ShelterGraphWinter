import {
  apiClient,
  type ApprovePlanInput,
  type CloseShelterInput,
  type CreatePlanInput,
  type CreateRequestInput,
  type UpdateAssignmentInput,
  type VerifyRequestInput,
} from "@/api/client";
import { mockTransport } from "@/mocks/transport";
import { useDevScenarioStore } from "@/state/stores";
import { resolveAccessToken } from "./authTransport";

function isMocksEnabled(): boolean {
  return useDevScenarioStore.getState().useMocks;
}

export const appTransport = {
  getShelters: () => (isMocksEnabled() ? mockTransport.getShelters() : apiClient.getShelters()),

  getMembership: async (accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getMembership()
      : apiClient.getMembership(await resolveAccessToken(accessToken)),

  getCoordinatorState: async (accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getCoordinatorState()
      : apiClient.getCoordinatorState(await resolveAccessToken(accessToken)),

  getRequest: async (id: string, accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getRequest(id)
      : apiClient.getRequest(id, await resolveAccessToken(accessToken)),

  getRequestPickup: async (id: string) => {
    if (isMocksEnabled()) return mockTransport.getRequestPickup(id);
    return apiClient.getRequestPickup(id, await resolveAccessToken(null));
  },

  createRequest: (
    body: CreateRequestInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.createRequest(body, context.idempotencyKey)
      : apiClient.createRequest(body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  verifyRequest: (
    id: string,
    body: VerifyRequestInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.verifyRequest(id, body, context.idempotencyKey)
      : apiClient.verifyRequest(id, body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  createPlan: (
    body: CreatePlanInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.createPlan(body, context.idempotencyKey)
      : apiClient.createPlan(body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  approvePlan: (
    id: string,
    body: ApprovePlanInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.approvePlan(id, body, context.idempotencyKey)
      : apiClient.approvePlan(id, body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  getMyAssignments: async (accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getMyAssignments()
      : apiClient.getMyAssignments(await resolveAccessToken(accessToken)),

  updateAssignment: (
    id: string,
    body: UpdateAssignmentInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.updateAssignment(id, body, context.idempotencyKey)
      : apiClient.updateAssignment(id, body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  closeShelter: (
    id: string,
    body: CloseShelterInput,
    context: { accessToken: string | null; idempotencyKey: string },
  ) =>
    isMocksEnabled()
      ? mockTransport.closeShelter(id, body, context.idempotencyKey)
      : apiClient.closeShelter(id, body, {
          accessToken: context.accessToken ?? "",
          idempotencyKey: context.idempotencyKey,
        }),

  createSimulationRun: (params: {
    seed: number;
    scenarioId: string;
    parentRunId?: string;
    branchFromT?: number;
  }) => mockTransport.createSimulationRun(params),

  getSimulationRun: (id: string) => mockTransport.getSimulationRun(id),
};
