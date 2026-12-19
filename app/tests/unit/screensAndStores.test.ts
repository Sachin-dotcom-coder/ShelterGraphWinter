import { describe, expect, it } from "vitest";
import { decideInitialRoute } from "@/auth/bootRouting";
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
