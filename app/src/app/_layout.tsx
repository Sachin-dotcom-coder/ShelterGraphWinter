import { Stack } from "expo-router";
import { AuthProvider, useAuth } from "../auth/AuthProvider";
import { MembershipProvider, useMembership } from "../auth/MembershipProvider";
import { OperationalQueryProvider } from "../query/OperationalQueryProvider";

function Routes() {
  const { membership } = useMembership();
  return (
    <Stack>
      <Stack.Screen name="index" />
      <Stack.Screen name="demo" />
      <Stack.Protected guard={membership?.role === "COMMUNITY"}>
        <Stack.Screen name="community" />
      </Stack.Protected>
      <Stack.Protected guard={membership?.role === "COORDINATOR"}>
        <Stack.Screen name="coordinator" />
      </Stack.Protected>
      <Stack.Protected guard={membership?.role === "RESPONDER"}>
        <Stack.Screen name="responder" />
      </Stack.Protected>
    </Stack>
  );
}

function MembershipRoutes() {
  const { status } = useAuth();
  // Keep the navigator mounted through startup. Drop membership on sign-out.
  return (
    <MembershipProvider key={status} enabled={status === "signed-in"}>
      <OperationalQueryProvider>
        <Routes />
      </OperationalQueryProvider>
    </MembershipProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <MembershipRoutes />
    </AuthProvider>
  );
}
