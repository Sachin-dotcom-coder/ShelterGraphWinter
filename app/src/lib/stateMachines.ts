export type RequestLifecycleStatus =
  "PENDING_VERIFICATION" | "VERIFIED" | "RESERVED" | "PICKED_UP" | "ADMITTED" | "CANCELLED";

export type AssignmentLifecycleStatus =
  "RESERVED" | "PICKED_UP" | "ADMITTED" | "CANCELLED" | "NEEDS_REVIEW";

export const REQUEST_STEPS: readonly Exclude<RequestLifecycleStatus, "CANCELLED">[] = [
  "PENDING_VERIFICATION",
  "VERIFIED",
  "RESERVED",
  "PICKED_UP",
  "ADMITTED",
];

export function isTerminalRequestStatus(status: RequestLifecycleStatus): boolean {
  return status === "ADMITTED" || status === "CANCELLED";
}

export function getRequestStepNumber(
  status: RequestLifecycleStatus,
  selfTravel = false,
): { current: number; total: number } {
  const steps = selfTravel ? REQUEST_STEPS.filter((s) => s !== "PICKED_UP") : REQUEST_STEPS;
  if (status === "CANCELLED") {
    return { current: 0, total: steps.length };
  }
  const idx = steps.indexOf(status);
  return {
    current: idx >= 0 ? idx + 1 : 1,
    total: steps.length,
  };
}

export type ResponderNextAction =
  | { nextStatus: "PICKED_UP"; label: "MARK PICKED UP" }
  | { nextStatus: "ADMITTED"; label: "MARK ADMITTED" };

export function getNextResponderAction(
  status: AssignmentLifecycleStatus,
  mode: "ASSISTED" | "SELF_TRAVEL" = "ASSISTED",
): ResponderNextAction | null {
  if (mode === "SELF_TRAVEL") {
    // Self-travel admission is coordinator-only (G3).
    return null;
  }
  if (status === "RESERVED") {
    return { nextStatus: "PICKED_UP", label: "MARK PICKED UP" };
  }
  if (status === "PICKED_UP") {
    return { nextStatus: "ADMITTED", label: "MARK ADMITTED" };
  }
  return null;
}

export function isValidResponderTransition(
  from: AssignmentLifecycleStatus,
  to: "PICKED_UP" | "ADMITTED" | "CANCELLED",
  mode: "ASSISTED" | "SELF_TRAVEL" = "ASSISTED",
): boolean {
  if (mode === "SELF_TRAVEL") return false;
  if (from === "RESERVED" && to === "PICKED_UP") return true;
  if (from === "PICKED_UP" && to === "ADMITTED") return true;
  return false;
}
