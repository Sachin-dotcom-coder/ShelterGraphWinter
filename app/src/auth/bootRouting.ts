/* eslint-disable i18next/no-literal-string -- Route identifiers are not translated UI copy. */
import { roleHome, type Role } from "./roleRouting";

export interface BootDecisionInput {
  ready: boolean;
  hasSeenIntro: boolean;
  session: { role: Role } | null;
  guestMode: boolean;
  onboardingComplete: boolean;
}

export type BootRoute =
  | "/splash"
  | "/(intro)"
  | "/(auth)/welcome"
  | "/(onboarding)/language"
  | "/community"
  | "/coordinator"
  | "/responder";

/**
 * Pure boot decision function (tasks.md NAV-3).
 */
export function decideInitialRoute(s: BootDecisionInput): BootRoute {
  if (!s.ready) return "/splash";
  if (!s.hasSeenIntro) return "/(intro)";
  if (!s.session && !s.guestMode) return "/(auth)/welcome";
  if (!s.onboardingComplete) return "/(onboarding)/language";
  if (s.guestMode) return "/community";
  return roleHome(s.session!.role) ?? "/(auth)/welcome";
}
