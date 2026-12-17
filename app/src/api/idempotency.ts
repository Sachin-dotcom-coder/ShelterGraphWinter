import { randomUUID } from "expo-crypto";

export function newOperationKey(): string {
  return randomUUID();
}
