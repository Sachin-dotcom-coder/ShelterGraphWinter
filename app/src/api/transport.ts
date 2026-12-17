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

function isMocksEnabled(): boolean {
  return useDevScenarioStore.getState().useMocks;
}

export const appTransport = {
  getShelters: () => (isMocksEnabled() ? mockTransport.getShelters() : apiClient.getShelters()),

  getMembership: (accessToken: string | null) =>
    isMocksEnabled() ? mockTransport.getMembership() : apiClient.getMembership(accessToken ?? ""),

  getCoordinatorState: (accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getCoordinatorState()
      : apiClient.getCoordinatorState(accessToken ?? ""),

  getRequest: (id: string, accessToken: string | null) =>
    isMocksEnabled() ? mockTransport.getRequest(id) : apiClient.getRequest(id, accessToken ?? ""),

  getRequestPickup: (id: string) =>
    isMocksEnabled() ? mockTransport.getRequestPickup(id) : Promise.resolve(null),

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

  getMyAssignments: (accessToken: string | null) =>
    isMocksEnabled()
      ? mockTransport.getMyAssignments()
      : apiClient.getMyAssignments(accessToken ?? ""),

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
