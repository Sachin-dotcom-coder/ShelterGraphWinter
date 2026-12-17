import { useEffect } from "react";
import * as Linking from "expo-linking";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../auth/AuthProvider";
import { MembershipProvider } from "../auth/MembershipProvider";
import { useEffectiveSession } from "../auth/RoleGate";
import { appQueryClient } from "../state/queryClient";
import { useCurrentRequestStore, useDevScenarioStore } from "../state/stores";
import { useAppFonts } from "../theme/useAppFonts";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Routes() {
  const { role } = useEffectiveSession();
  const useMocks = useDevScenarioStore((s) => s.useMocks);

  return (
    <Stack screenOptions={{ headerShown: false, animation: "none" }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="demo" />
      <Stack.Protected guard={role === "COMMUNITY"}>
        <Stack.Screen name="community" />
      </Stack.Protected>
      <Stack.Protected guard={role === "COORDINATOR"}>
        <Stack.Screen name="coordinator" />
      </Stack.Protected>
      <Stack.Protected guard={role === "RESPONDER"}>
        <Stack.Screen name="responder" />
      </Stack.Protected>
      <Stack.Protected guard={__DEV__ || useMocks}>
        <Stack.Screen name="dev" />
      </Stack.Protected>
    </Stack>
  );
}

function MembershipRoutes() {
  const { status } = useAuth();
  return (
    <MembershipProvider key={status} enabled={status === "signed-in"}>
      <Routes />
    </MembershipProvider>
  );
}

export default function RootLayout() {
  const { ready } = useAppFonts(3000);
  const hydrateRequest = useCurrentRequestStore((s) => s.hydrate);
  const applyScenarioPreset = useDevScenarioStore((s) => s.applyScenarioPreset);

  useEffect(() => {
    void hydrateRequest();
  }, [hydrateRequest]);

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      if (parsed.path?.includes("dev/scenario")) {
        const name = typeof parsed.queryParams?.name === "string" ? parsed.queryParams.name : "";
        if (name) applyScenarioPreset(name);
      }
    };
    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener("url", ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, [applyScenarioPreset]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={appQueryClient}>
        <StatusBar style="dark" />
        <AuthProvider>
          <MembershipRoutes />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
