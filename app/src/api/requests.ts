import { apiClient } from "./client";
import type { CreateRequestInput } from "./client";
import { newOperationKey } from "./idempotency";

export function prepareRequestSubmission(payload: CreateRequestInput) {
  // Freeze the wire payload once. Editing the form creates a different operation.
  const original = JSON.stringify(payload);
  const idempotencyKey = newOperationKey();
  return {
    idempotencyKey,
    submit(accessToken: string, client = apiClient) {
      return client.createRequest(JSON.parse(original) as CreateRequestInput, {
        accessToken,
        idempotencyKey,
      });
    },
  };
}
