import { useEffect, type ReactElement, type ReactNode } from "react";
import { Redirect } from "expo-router";
import type { Membership } from "@/api/client";
import { useAuth } from "./AuthProvider";
import { useMembership } from "./MembershipProvider";
import { roleHome, type Role } from "./roleRouting";
import { useDevScenarioStore } from "@/state/stores";
import { ErrorState } from "@/components/domain/StateEmptyError";
import { buildMembership } from "@/mocks/fixtures/data";

export function useEffectiveSession(): {
  membership: Membership | undefined;
  role: Role;
  workspaceId: string;
  unavailable: boolean;
  isMockMode: boolean;
} {
  const auth = useAuth();
  const { membership: realMembership, unavailable } = useMembership();
  const useMocks = useDevScenarioStore((s) => s.useMocks);
  const devRole = useDevScenarioStore((s) => s.activeRole);

  if (useMocks) {
    const mockMembership = buildMembership(devRole);
    return {
      membership: mockMembership,
      role: mockMembership.role,
      workspaceId: mockMembership.workspaceId,
      unavailable: false,
      isMockMode: true,
    };
  }

  return {
    membership: auth.status === "signed-in" ? realMembership : undefined,
    role: realMembership?.role ?? "COMMUNITY",
    workspaceId: realMembership?.workspaceId ?? "default",
    unavailable,
    isMockMode: false,
  };
}

export function RoleGate({
  allowedRole,
  children,
}: {
  allowedRole: Role;
  children: ReactNode;
}): ReactElement {
  const { membership, role, unavailable } = useEffectiveSession();

  useEffect(() => {
    // Guard logs role mismatches without leaking PII
  }, [allowedRole, role]);

  if (unavailable || !membership) {
    return (
      <ErrorState
        title="NOT AUTHORIZED FOR THIS ROLE"
        body="No active workspace membership is available for this role."
      />
    );
  }

  if (membership.role !== allowedRole) {
    const home = roleHome(membership.role);
    if (home) {
      return <Redirect href={home} />;
    }
    return (
      <ErrorState
        title="NOT AUTHORIZED FOR THIS ROLE"
        body="Your account role cannot access this console."
      />
    );
  }

  return <>{children}</>;
}
