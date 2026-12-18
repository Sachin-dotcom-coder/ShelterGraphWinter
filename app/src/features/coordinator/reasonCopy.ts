import type { Plan } from "@/api/client";
import i18n from "@/i18n";

export type UnassignedReasonCode = Plan["unassigned"][number]["reason"];

export const UNASSIGNED_REASON_COPY: Record<UnassignedReasonCode, string> = {
  no_compatible_shelter: "No open shelter matches all group requirements",
  insufficient_capacity: "Open compatible shelters lack enough beds for the whole group",
  no_route: "No reachable route available under current routing data",
  outcompeted: "Higher-urgency groups filled the available compatible beds",
  no_team: "No rescue team with sufficient seats is currently available",
};

const REASON_KEY_MAP: Record<UnassignedReasonCode, string> = {
  no_compatible_shelter: "msg.reasonNoCompatibleShelter",
  insufficient_capacity: "msg.reasonInsufficientCapacity",
  no_route: "msg.reasonNoRoute",
  outcompeted: "msg.reasonOutcompeted",
  no_team: "msg.reasonNoTeam",
};

export function translateUnassignedReason(reason: UnassignedReasonCode): string {
  const key = REASON_KEY_MAP[reason];
  if (key) {
    return i18n.t(key);
  }
  return i18n.t("msg.reasonUnknown", { code: String(reason).toUpperCase() });
}
