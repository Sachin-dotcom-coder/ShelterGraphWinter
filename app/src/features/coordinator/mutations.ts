import type {
  ApprovePlanInput,
  CloseShelterInput,
  CreatePlanInput,
  UpdateAssignmentInput,
  VerifyRequestInput,
} from "@/api/client";
import { appTransport } from "@/api/transport";
import { queryKeys } from "@/state/queryClient";
import { useApiMutation } from "@/state/useApiMutation";

export function useVerifyRequestMutation(workspaceId: string) {
  return useApiMutation({
    mutationFn: (vars: { id: string; body: VerifyRequestInput }, ctx) =>
      appTransport.verifyRequest(vars.id, vars.body, ctx),
    invalidateKeys: [queryKeys.state.snapshot(workspaceId)],
  });
}

export function useCreatePlanMutation(workspaceId: string) {
  return useApiMutation({
    mutationFn: (body: CreatePlanInput, ctx) => appTransport.createPlan(body, ctx),
    invalidateKeys: [queryKeys.state.snapshot(workspaceId)],
  });
}

export function useApprovePlanMutation(workspaceId: string) {
  return useApiMutation({
    mutationFn: (vars: { planId: string; body: ApprovePlanInput }, ctx) =>
      appTransport.approvePlan(vars.planId, vars.body, ctx),
    invalidateKeys: [queryKeys.state.snapshot(workspaceId), queryKeys.shelters.all],
  });
}

export function useCloseShelterMutation(workspaceId: string) {
  return useApiMutation({
    mutationFn: (vars: { shelterId: string; body: CloseShelterInput }, ctx) =>
      appTransport.closeShelter(vars.shelterId, vars.body, ctx),
    invalidateKeys: [queryKeys.state.snapshot(workspaceId), queryKeys.shelters.all],
  });
}

export function useCoordinatorAssignmentMutation(workspaceId: string) {
  return useApiMutation({
    mutationFn: (vars: { assignmentId: string; body: UpdateAssignmentInput }, ctx) =>
      appTransport.updateAssignment(vars.assignmentId, vars.body, ctx),
    invalidateKeys: [queryKeys.state.snapshot(workspaceId), queryKeys.shelters.all],
  });
}
