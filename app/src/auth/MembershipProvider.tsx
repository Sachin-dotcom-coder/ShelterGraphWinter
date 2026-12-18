import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import i18n from "@/i18n";
import { apiClient } from "../api/client";
import type { Membership } from "../api/client";
import { useAuth } from "./AuthProvider";

const MembershipContext = createContext<{ membership?: Membership; unavailable: boolean }>({
  unavailable: false,
});

export function MembershipProvider({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const { accessToken } = useAuth();
  const [result, setResult] = useState<{ membership?: Membership; unavailable: boolean }>({
    unavailable: false,
  });
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    accessToken()
      .then((token) => {
        if (!token) throw new Error(i18n.t("msg.sessionExpired"));
        return apiClient.getMembership(token);
      })
      .then((membership) => {
        if (current) setResult({ membership, unavailable: false });
      })
      .catch(() => {
        if (current) setResult({ unavailable: true });
      });
    return () => {
      current = false;
    };
  }, [accessToken, enabled]);
  return <MembershipContext.Provider value={result}>{children}</MembershipContext.Provider>;
}

export function useMembership() {
  return useContext(MembershipContext);
}
