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

export interface StatusMeta {
  label: string;
  icon: SolarIconName;
  a11yText: string;
  inverted?: boolean;
  hatched?: boolean;
  muted?: boolean;
}

export const STATUS_META: Record<AllStatusKey, StatusMeta> = {
  PENDING_VERIFICATION: {
    label: "PENDING VERIFICATION",
    icon: "clock-circle",
    a11yText: "Pending verification",
  },
  VERIFIED: {
    label: "VERIFIED",
    icon: "checklist-minimalistic",
    a11yText: "Verified",
  },
  RESERVED: {
    label: "RESERVED",
    icon: "shield-check",
    a11yText: "Reserved",
    inverted: true,
  },
  PICKED_UP: {
    label: "PICKED UP",
    icon: "bus",
    a11yText: "Picked up",
    inverted: true,
  },
  ADMITTED: {
    label: "ADMITTED",
    icon: "home-2",
    a11yText: "Admitted to shelter",
    inverted: true,
  },
  CANCELLED: {
    label: "CANCELLED",
    icon: "close-square",
    a11yText: "Cancelled",
    muted: true,
  },
  NEEDS_REVIEW: {
    label: "NEEDS REVIEW",
    icon: "danger-triangle",
    a11yText: "Needs human review",
    muted: true,
  },
  PROPOSED: {
    label: "PROPOSED",
    icon: "routing-2",
    a11yText: "Proposed assignment, not yet reserved",
  },
  PARTIALLY_APPROVED: {
    label: "PARTIALLY APPROVED",
    icon: "checklist-minimalistic",
    a11yText: "Partially approved",
  },
  APPROVED: {
    label: "APPROVED",
    icon: "shield-check",
    a11yText: "Approved",
    inverted: true,
  },
  STALE: {
    label: "STALE",
    icon: "refresh",
    a11yText: "Stale data, refresh required",
    muted: true,
  },
  FAILED: {
    label: "FAILED",
    icon: "danger-triangle",
    a11yText: "Failed",
    muted: true,
  },
  OPEN: {
    label: "OPEN",
    icon: "home-2",
    a11yText: "Shelter open",
  },
  CLOSED: {
    label: "CLOSED",
    icon: "lock-keyhole",
    a11yText: "Shelter closed",
    inverted: true,
    hatched: true,
  },
  FULL: {
    label: "FULL",
    icon: "bed",
    a11yText: "Shelter full",
    muted: true,
  },
  AVAILABLE: {
    label: "AVAILABLE",
    icon: "bus",
    a11yText: "Team available",
  },
  BUSY: {
    label: "BUSY",
    icon: "bus",
    a11yText: "Team busy",
    inverted: true,
  },
  OFFLINE: {
    label: "OFFLINE",
    icon: "wi-fi-router-minimalistic",
    a11yText: "Offline",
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
  icon: SolarIconName;
  variant: "linear" | "bold";
  inverted: boolean;
  a11yText: string;
}

export const URGENCY_META: Record<UrgencyLevel, UrgencyMeta> = {
  LOW: {
    level: "LOW",
    numeric: 1,
    label: "LOW",
    icon: "alt-arrow-up",
    variant: "linear",
    inverted: false,
    a11yText: "Urgency low",
  },
  MEDIUM: {
    level: "MEDIUM",
    numeric: 3,
    label: "MEDIUM",
    icon: "double-alt-arrow-up",
    variant: "linear",
    inverted: false,
    a11yText: "Urgency medium",
  },
  HIGH: {
    level: "HIGH",
    numeric: 4,
    label: "HIGH",
    icon: "danger-triangle",
    variant: "bold",
    inverted: false,
    a11yText: "Urgency high",
  },
  CRITICAL: {
    level: "CRITICAL",
    numeric: 5,
    label: "CRITICAL",
    icon: "danger-square",
    variant: "bold",
    inverted: true,
    a11yText: "Urgency critical",
  },
};

export function numericUrgencyToLevel(urgency?: number): UrgencyLevel {
  if (!urgency || urgency <= 2) return "LOW";
  if (urgency === 3) return "MEDIUM";
  if (urgency === 4) return "HIGH";
  return "CRITICAL";
}
