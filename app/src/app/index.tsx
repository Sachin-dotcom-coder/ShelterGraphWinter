import { useState } from "react";
import { Link } from "expo-router";
import { Button, Text, View } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import { useMembership } from "../auth/MembershipProvider";
import { roleHome } from "../auth/roleRouting";

export default function WelcomeScreen() {
  const auth = useAuth();
  const { membership, unavailable } = useMembership();
  const home = roleHome(membership?.role);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setError("");
    setBusy(true);
    try {
      await auth.login();
    } catch {
      setError("Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ padding: 24, gap: 16 }}>
      <Text>WinterLink</Text>
      {!auth.configured && <Text>Connect a development Cognito stack to sign in.</Text>}
      {auth.status === "signed-in" ? (
        <Button
          title="Sign out"
          onPress={() => {
            void auth.logout().catch(() => setError("Sign-out could not finish."));
          }}
        />
      ) : (
        <Button
          title="Sign in"
          disabled={!auth.configured || busy || auth.status === "loading"}
          onPress={() => {
            void signIn();
          }}
        />
      )}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {auth.status === "signed-in" && unavailable && <Text>No active workspace access.</Text>}
      {home && <Link href={home}>Open your workspace</Link>}
      <Link href="/demo">Open the synthetic demo</Link>
    </View>
  );
}
