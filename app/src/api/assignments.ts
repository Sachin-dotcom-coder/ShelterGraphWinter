import { apiClient } from "./client";
import type { CommittedAssignment, UpdateAssignmentInput } from "./client";
import { newOperationKey } from "./idempotency";

export function prepareAssignmentUpdate(
  assignment: CommittedAssignment,
  status: UpdateAssignmentInput["status"],
  idempotencyKey = newOperationKey(),
) {
  const body = { status, expectedVersion: assignment.version };
  return (accessToken: string, client = apiClient) =>
    client.updateAssignment(assignment.id, body, { accessToken, idempotencyKey });
}

export function prepareShelterClosure(id: string, version: number, reason?: string) {
  const idempotencyKey = newOperationKey();
  return (accessToken: string, client = apiClient) =>
    client.closeShelter(id, { expectedVersion: version, reason }, { accessToken, idempotencyKey });
}
