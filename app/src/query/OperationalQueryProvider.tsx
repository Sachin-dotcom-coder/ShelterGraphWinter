import NetInfo from "@react-native-community/netinfo";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Platform } from "react-native";

export function OperationalQueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 4000,
            refetchOnReconnect: true,
            retry: false,
            refetchIntervalInBackground: false,
          },
          mutations: { retry: false, networkMode: "always" },
        },
      }),
  );

  useEffect(() => {
    if (Platform.OS === "web") return;
    focusManager.setFocused(AppState.currentState === "active");
    const focus = AppState.addEventListener("change", (state) =>
      focusManager.setFocused(state === "active"),
    );
    onlineManager.setEventListener((setOnline) =>
      NetInfo.addEventListener((state) => {
        if (state.isConnected !== null)
          setOnline(state.isConnected && state.isInternetReachable !== false);
      }),
    );
    return () => {
      focus.remove();
      focusManager.setFocused(undefined);
      onlineManager.setEventListener(() => () => undefined);
    };
  }, []);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
