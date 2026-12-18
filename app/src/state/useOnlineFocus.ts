import { useCallback, useEffect, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useDevScenarioStore } from "./stores";

export function useOnlineFocusWiring(): { isOnline: boolean; isAppActive: boolean } {
  const forcedError = useDevScenarioStore((s) => s.forcedError);
  const [netOnline, setNetOnline] = useState(true);
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === "active");

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state: AppStateStatus) => {
      const active = state === "active";
      setIsAppActive(active);
      focusManager.setFocused(active);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected ?? true) && state.isInternetReachable !== false;
      setNetOnline(online);
      onlineManager.setOnline(online && forcedError !== "offline");
    });
    return () => unsub();
  }, [forcedError]);

  useEffect(() => {
    onlineManager.setOnline(netOnline && forcedError !== "offline");
  }, [netOnline, forcedError]);

  return {
    isOnline: netOnline && forcedError !== "offline",
    isAppActive,
  };
}

export function usePollWhileFocused({
  enabled,
  isTerminal = false,
  intervalMs = 5000,
  errorCount = 0,
  refetch,
}: {
  enabled: boolean;
  isTerminal?: boolean;
  intervalMs?: number;
  errorCount?: number;
  refetch: () => Promise<unknown> | void;
}): void {
  const [isFocused, setIsFocused] = useState(true);
  const { isOnline, isAppActive } = useOnlineFocusWiring();

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );

  useEffect(() => {
    if (!enabled || !isFocused || !isOnline || !isAppActive || isTerminal) return;
    const backoffFactor = Math.min(4, 2 ** Math.min(errorCount, 2));
    const delay = errorCount > 0 ? intervalMs * backoffFactor : intervalMs;

    const timer = setInterval(() => {
      void refetch();
    }, delay);

    return () => clearInterval(timer);
  }, [enabled, isFocused, isOnline, isAppActive, isTerminal, intervalMs, errorCount, refetch]);
}
