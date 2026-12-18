import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { queryKeys } from "@/state/queryClient";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";

export function usePrivatePickup(id: string | null, version: number, enabled = true) {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const { isOnline, isAppActive } = useOnlineFocusWiring();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  const visible = Boolean(id) && enabled && focused && isAppActive && isOnline;
  const query = useQuery({
    queryKey: [...queryKeys.requests.pickup(id ?? "none"), version],
    queryFn: () => appTransport.getRequestPickup(id!),
    enabled: visible,
    gcTime: 0,
    staleTime: 0,
    refetchInterval: visible ? 5000 : false,
    retry: false,
  });
  const data = query.data;
  const expired = data && "expiresAt" in data && now >= Number(data.expiresAt) * 1000;
  return {
    ...query,
    data: visible && !query.isFetching && !query.isError && !expired ? data : undefined,
  };
}
