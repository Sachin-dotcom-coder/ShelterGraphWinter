import type { Plan } from "@/api/client";

export type UnassignedReasonCode = Plan["unassigned"][number]["reason"];

export const UNASSIGNED_REASON_COPY: Record<UnassignedReasonCode, string> = {
  no_compatible_shelter: "No open shelter matches all group requirements",
  insufficient_capacity: "Open compatible shelters lack enough beds for the whole group",
  no_route: "No reachable route available under current routing data",
  outcompeted: "Higher-urgency groups filled the available compatible beds",
  no_team: "No rescue team with sufficient seats is currently available",
};

export function translateUnassignedReason(reason: UnassignedReasonCode): string {
  return UNASSIGNED_REASON_COPY[reason] ?? reason.toUpperCase();
}
