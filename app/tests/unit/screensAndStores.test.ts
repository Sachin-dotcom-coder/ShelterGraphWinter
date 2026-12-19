import { describe, expect, it } from "vitest";
import { decideInitialRoute } from "@/auth/bootRouting";
import {
  FREE_FOREVER_FEATURES,
  cancelSubscription,
  changePlan,
  reactivateSubscription,
  requiresEntitlement,
  subscribe,
  type GatedExtraFeature,
} from "@/features/subscription/plans";
import { profileEditSchema } from "@/app/account/edit";

describe("decideInitialRoute", () => {
  it("returns /splash when not ready", () => {
    expect(
      decideInitialRoute({
        ready: false,
        hasSeenIntro: false,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/splash");
  });

  it("returns /(intro) when intro has not been seen", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: false,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/(intro)");
  });

  it("returns /(auth)/welcome when signed out and not guest", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/(auth)/welcome");
  });

  it("returns /(onboarding)/language when onboarding incomplete", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: true,
        onboardingComplete: false,
      }),
    ).toBe("/(onboarding)/language");
  });

  it("returns /community for guest mode after onboarding", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: true,
        onboardingComplete: true,
      }),
    ).toBe("/community");
  });

  it("routes signed-in roles to their home screens", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: { role: "COORDINATOR" },
        guestMode: false,
        onboardingComplete: true,
      }),
    ).toBe("/coordinator");
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: { role: "RESPONDER" },
        guestMode: false,
        onboardingComplete: true,
      }),
    ).toBe("/responder");
  });
});

describe("subscription plans", () => {
  it("never overlaps FREE_FOREVER_FEATURES with gated extras", () => {
    const gated: GatedExtraFeature[] = [
      "alertAreas",
      "quietHours",
      "supporterBadge",
      "csvExport",
      "extraSeats",
    ];
    for (const f of FREE_FOREVER_FEATURES) {
      expect(gated as string[]).not.toContain(f);
    }
  });

  it("handles subscribe, cancel, reactivate, and changePlan", () => {
    const now = "2026-12-19T00:00:00.000Z";
    const sub = subscribe("supporter", "monthly", now);
    expect(sub.planId).toBe("supporter");
    expect(sub.status).toBe("active");
    expect(sub.renewsAt).toBeDefined();

    const canceled = cancelSubscription(sub);
    expect(canceled.status).toBe("canceled");
    expect(canceled.endsAt).toBe(sub.renewsAt);

    const reactivated = reactivateSubscription(canceled);
    expect(reactivated.status).toBe("active");
    expect(reactivated.endsAt).toBeUndefined();

    const upgraded = changePlan(reactivated, "organization", "yearly", now);
    expect(upgraded.planId).toBe("organization");
    expect(upgraded.billing).toBe("yearly");

    const free = changePlan(upgraded, "free", "monthly", now);
    expect(free.planId).toBe("free");
    expect(free.status).toBe("none");
  });

  it("gates alertAreas limits and extras by plan", () => {
    expect(requiresEntitlement("alertAreas", "free").limit).toBe(1);
    expect(requiresEntitlement("alertAreas", "supporter").limit).toBe(5);
    expect(requiresEntitlement("alertAreas", "organization").limit).toBe(20);
    expect(requiresEntitlement("csvExport", "free").allowed).toBe(false);
    expect(requiresEntitlement("csvExport", "organization").allowed).toBe(true);
  });
});

describe("profileEditSchema", () => {
  it("accepts valid displayName and optional phone", () => {
    expect(
      profileEditSchema.safeParse({ displayName: "Asha", phone: "9999999999" })
        .success,
    ).toBe(true);
    expect(profileEditSchema.safeParse({ displayName: "Asha" }).success).toBe(
      true,
    );
  });

  it("rejects blank displayName", () => {
    expect(profileEditSchema.safeParse({ displayName: "   " }).success).toBe(
      false,
    );
  });
});
