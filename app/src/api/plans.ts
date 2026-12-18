import i18n from "@/i18n";
import { apiClient } from "./client";
import type { CreatePlanInput, PlanningProposal } from "./client";
import { newOperationKey } from "./idempotency";

export function preparePlanning(body: CreatePlanInput) {
  const intent = { ...body };
  const idempotencyKey = newOperationKey();
  return (accessToken: string, client = apiClient) =>
    client.createPlan(intent, { accessToken, idempotencyKey });
}

export function prepareApproval(plan: PlanningProposal, candidateId: string) {
  if (plan.status !== "PROPOSED" || !plan.assignments.some((item) => item.id === candidateId)) {
    throw new Error(i18n.t("msg.selectFreshProposal"));
  }
  const body = {
    assignmentIds: [candidateId],
    expectedPlanVersion: plan.version,
    snapshotVersion: plan.snapshotVersion,
  };
  const idempotencyKey = newOperationKey();
  return (accessToken: string, client = apiClient) =>
    client.approvePlan(plan.id, body, { accessToken, idempotencyKey });
}
