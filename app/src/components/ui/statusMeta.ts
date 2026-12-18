import type { SolarIconName } from "../../../assets/icons/solar";

export type AllStatusKey =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "RESERVED"
  | "PICKED_UP"
  | "ADMITTED"
  | "CANCELLED"
  | "NEEDS_REVIEW"
  | "PROPOSED"
  | "PARTIALLY_APPROVED"
  | "APPROVED"
  | "STALE"
  | "FAILED"
  | "OPEN"
  | "CLOSED"
  | "FULL"
  | "AVAILABLE"
  | "BUSY"
  | "OFFLINE";

export type PillSemanticTone =
  "amber" | "ice" | "success" | "muted" | "danger" | "navy" | "default";

export interface StatusMeta {
  label: string;
  labelKey: string;
  icon: SolarIconName;
  a11yText: string;
  pillTone: PillSemanticTone;
  inverted?: boolean;
  hatched?: boolean;
  muted?: boolean;
}

export const STATUS_META: Record<AllStatusKey, StatusMeta> = {
  PENDING_VERIFICATION: {
    label: "Waiting to check",
    labelKey: "label.statusWaiting",
    icon: "hourglass",
    a11yText: "Waiting to check",
    pillTone: "amber",
  },
  VERIFIED: {
    label: "Verified",
    labelKey: "label.statusVerified",
    icon: "check-circle",
    a11yText: "Verified",
    pillTone: "ice",
  },
  RESERVED: {
    label: "Reserved",
    labelKey: "label.statusReserved",
    icon: "home-2",
    a11yText: "Reserved",
    pillTone: "success",
  },
  PICKED_UP: {
    label: "Picked up",
    labelKey: "label.statusPickedUp",
    icon: "bus",
    a11yText: "Picked up",
    pillTone: "ice",
  },
  ADMITTED: {
    label: "Admitted",
    labelKey: "label.statusAdmitted",
    icon: "shield-check",
    a11yText: "Admitted to shelter",
    pillTone: "success",
  },
  CANCELLED: {
    label: "Cancelled",
    labelKey: "label.statusCancelled",
    icon: "close-circle",
    a11yText: "Cancelled",
    pillTone: "muted",
    muted: true,
  },
  NEEDS_REVIEW: {
    label: "Needs review",
    labelKey: "label.statusNeedsReview",
    icon: "danger-triangle",
    a11yText: "Needs human review",
    pillTone: "amber",
  },
  PROPOSED: {
    label: "Proposed",
    labelKey: "label.statusProposed",
    icon: "routing-2",
    a11yText: "Proposed assignment, not yet reserved",
    pillTone: "ice",
  },
  PARTIALLY_APPROVED: {
    label: "Partial",
    labelKey: "label.statusReserved",
    icon: "checklist-minimalistic",
    a11yText: "Partially approved",
    pillTone: "ice",
  },
  APPROVED: {
    label: "Approved",
    labelKey: "label.statusReserved",
    icon: "shield-check",
    a11yText: "Approved",
    pillTone: "success",
  },
  STALE: {
    label: "Stale",
    labelKey: "label.statusNeedsReview",
    icon: "refresh",
    a11yText: "Stale data, refresh required",
    pillTone: "amber",
  },
  FAILED: {
    label: "Failed",
    labelKey: "label.statusUnknown",
    icon: "danger-circle",
    a11yText: "Failed",
    pillTone: "danger",
  },
  OPEN: {
    label: "Open",
    labelKey: "label.open",
    icon: "home-2",
    a11yText: "Shelter open",
    pillTone: "success",
  },
  CLOSED: {
    label: "Closed",
    labelKey: "label.closed",
    icon: "lock-keyhole",
    a11yText: "Shelter closed",
    pillTone: "muted",
    hatched: true,
    muted: true,
  },
  FULL: {
    label: "Full",
    labelKey: "label.closed",
    icon: "bed",
    a11yText: "Shelter full",
    pillTone: "amber",
  },
  AVAILABLE: {
    label: "Available",
    labelKey: "label.open",
    icon: "bus",
    a11yText: "Team available",
    pillTone: "success",
  },
  BUSY: {
    label: "Busy",
    labelKey: "label.closed",
    icon: "bus",
    a11yText: "Team busy",
    pillTone: "navy",
    inverted: true,
  },
  OFFLINE: {
    label: "Offline",
    labelKey: "label.closed",
    icon: "wi-fi-router-minimalistic",
    a11yText: "Offline",
    pillTone: "muted",
    muted: true,
  },
};

export function normalizeStatusKey(raw: string): AllStatusKey {
  const upper = raw.trim().toUpperCase().replace(/\s+/g, "_");
  if (upper in STATUS_META) {
    return upper as AllStatusKey;
  }
  if (upper === "REQUESTED") return "PENDING_VERIFICATION";
  if (upper === "PLANNED") return "PROPOSED";
  return "PENDING_VERIFICATION";
}

export type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface UrgencyMeta {
  level: UrgencyLevel;
  numeric: number;
  label: string;
  labelKey: string;
  icon: SolarIconName;
  variant: "linear" | "bold";
  pillTone: PillSemanticTone;
  inverted: boolean;
  a11yText: string;
}

export const URGENCY_META: Record<UrgencyLevel, UrgencyMeta> = {
  LOW: {
    level: "LOW",
    numeric: 1,
    label: "Low",
    labelKey: "label.low",
    icon: "alt-arrow-up",
    variant: "linear",
    pillTone: "default",
    inverted: false,
    a11yText: "Urgency low",
  },
  MEDIUM: {
    level: "MEDIUM",
    numeric: 3,
    label: "Medium",
    labelKey: "label.medium",
    icon: "double-alt-arrow-up",
    variant: "linear",
    pillTone: "ice",
    inverted: false,
    a11yText: "Urgency medium",
  },
  HIGH: {
    level: "HIGH",
    numeric: 4,
    label: "High",
    labelKey: "label.high",
    icon: "danger-triangle",
    variant: "bold",
    pillTone: "amber",
    inverted: false,
    a11yText: "Urgency high",
  },
  CRITICAL: {
    level: "CRITICAL",
    numeric: 5,
    label: "Critical",
    labelKey: "label.critical",
    icon: "danger-triangle",
    variant: "bold",
    pillTone: "danger",
    inverted: false,
    a11yText: "Urgency critical",
  },
};

export function numericUrgencyToLevel(urgency?: number): UrgencyLevel {
  if (!urgency || urgency <= 2) return "LOW";
  if (urgency === 3) return "MEDIUM";
  if (urgency === 4) return "HIGH";
  return "CRITICAL";
}
