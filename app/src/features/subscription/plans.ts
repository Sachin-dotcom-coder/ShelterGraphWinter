import type {
  BillingPeriod,
  PlanId,
  SubscriptionState,
} from "@/state/appStore";

export const FREE_FOREVER_FEATURES = [
  "browseShelters",
  "requestAssistance",
  "reportSomeone",
  "trackStatus",
  "directions",
  "responderTasks",
  "coordinatorQueue",
  "coordinatorPlan",
  "coordinatorCloseShelter",
  "inAppAlerts",
] as const;

export type FreeForeverFeature = (typeof FREE_FOREVER_FEATURES)[number];

export type GatedExtraFeature =
  | "alertAreas"
  | "quietHours"
  | "supporterBadge"
  | "csvExport"
  | "extraSeats";

export interface PlanDefinition {
  id: PlanId;
  nameKey: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  alertAreasLimit: number;
  quietHours: boolean;
  csvExport: boolean;
  extraSeats: boolean;
  highlight?: boolean;
  features: readonly string[];
}

export const PLANS: readonly PlanDefinition[] = [
  {
    id: "free",
    nameKey: "label.planFree",
    monthlyPriceInr: 0,
    yearlyPriceInr: 0,
    alertAreasLimit: 1,
    quietHours: false,
    csvExport: false,
    extraSeats: false,
    features: [
      "label.featAllHelpFree",
      "label.featOneAlertArea",
      "label.featInAppAlerts",
    ],
  },
  {
    id: "supporter",
    nameKey: "label.planSupporter",
    monthlyPriceInr: 49,
    yearlyPriceInr: 490,
    alertAreasLimit: 5,
    quietHours: true,
    csvExport: false,
    extraSeats: false,
    highlight: true,
    features: [
      "label.featAllHelpFree",
      "label.featFiveAlertAreas",
      "label.featQuietHours",
      "label.featSupporterBadge",
    ],
  },
  {
    id: "organization",
    nameKey: "label.planOrg",
    monthlyPriceInr: 499,
    yearlyPriceInr: 4990,
    alertAreasLimit: 20,
    quietHours: true,
    csvExport: true,
    extraSeats: true,
    features: [
      "label.featAllHelpFree",
      "label.featExtraSeats",
      "label.featCsvExport",
      "label.featPrioritySupport",
    ],
  },
];

export function getPlanById(id: PlanId): PlanDefinition {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]!;
}

export function requiresEntitlement(
  feature: GatedExtraFeature,
  planId: PlanId,
): { allowed: boolean; limit?: number } {
  const plan = getPlanById(planId);
  switch (feature) {
    case "alertAreas":
      return { allowed: true, limit: plan.alertAreasLimit };
    case "quietHours":
      return { allowed: plan.quietHours };
    case "supporterBadge":
      return { allowed: plan.id === "supporter" || plan.id === "organization" };
    case "csvExport":
      return { allowed: plan.csvExport };
    case "extraSeats":
      return { allowed: plan.extraSeats };
  }
}

function addBillingPeriod(nowIso: string, billing: BillingPeriod): string {
  const d = new Date(nowIso);
  if (billing === "yearly") {
    d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString();
}

export function subscribe(
  planId: PlanId,
  billing: BillingPeriod,
  nowIso: string = new Date().toISOString(),
): SubscriptionState {
  if (planId === "free") {
    return { planId: "free", status: "none", billing: "monthly" };
  }
  return {
    planId,
    status: "active",
    billing,
    startedAt: nowIso,
    renewsAt: addBillingPeriod(nowIso, billing),
    endsAt: undefined,
  };
}

export function cancelSubscription(state: SubscriptionState): SubscriptionState {
  if (state.planId === "free") return state;
  return {
    ...state,
    status: "canceled",
    endsAt: state.renewsAt,
  };
}

export function reactivateSubscription(state: SubscriptionState): SubscriptionState {
  if (state.planId === "free") return state;
  return {
    ...state,
    status: "active",
    endsAt: undefined,
  };
}

export function changePlan(
  state: SubscriptionState,
  nextPlanId: PlanId,
  nextBilling: BillingPeriod = state.billing,
  nowIso: string = new Date().toISOString(),
): SubscriptionState {
  return subscribe(nextPlanId, nextBilling, nowIso);
}
