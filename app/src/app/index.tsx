import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../auth/AuthProvider";
import { useMembership } from "../auth/MembershipProvider";
import { roleHome, type Role } from "../auth/roleRouting";
import { DataGrid } from "../components/domain/DataGrid";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "../components/ui/Button";
import { ChipStrip } from "../components/ui/ChipStrip";
import { Strip } from "../components/ui/HairlineGrid";
import { NoticeBanner } from "../components/ui/NoticeBanner";
import { Text } from "../components/ui/Text";
import { COMMUNITY_DISCLAIMER } from "../features/community/copy";
import { useDevScenarioStore } from "../state/stores";
import { TEST_IDS } from "../testing/ids";
import { color, space } from "../theme/tokens";

export default function WelcomeScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { membership, unavailable } = useMembership();
  const scenario = useDevScenarioStore();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const realHome = roleHome(membership?.role);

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

  const openRoleWorkspace = (role: Role) => {
    scenario.setUseMocks(true);
    scenario.setActiveRole(role);
    const target = roleHome(role);
    if (target) router.push(target);
  };

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Strip label="WINTERLINK · COLD-WAVE LOGISTICS PROTOTYPE" mono />
        <NoticeBanner
          testID={TEST_IDS.disclaimerBanner}
          variant="disclaimer"
          message={COMMUNITY_DISCLAIMER}
        />

        <View style={styles.heroCard}>
          <Text variant="labelUppercase" tone="muted">
            SHELTERGRAPH MOBILE
          </Text>
          <Text variant="headlineLg">CHOOSE ROLE OR SIGN IN</Text>
          <Text variant="bodyMd" align="left">
            Three role-based consoles share one contract: Community shelter discovery and outreach
            requests, Coordinator verification and optimization, and Responder pickup updates.
          </Text>
        </View>

        <DataGrid
          items={[
            { label: "MODE", value: scenario.useMocks ? "SYNTHETIC MOCKS" : "LIVE API" },
            { label: "ACTIVE ROLE", value: membership?.role ?? scenario.activeRole },
          ]}
        />

        <View style={styles.section}>
          <Text variant="labelUppercase">SYNTHETIC DEMO CONSOLE (NO LOGIN REQUIRED)</Text>
          <ChipStrip<Role>
            value={scenario.activeRole}
            onChange={(r) => scenario.setActiveRole(r)}
            options={[
              { value: "COMMUNITY", label: "COMMUNITY" },
              { value: "COORDINATOR", label: "COORDINATOR" },
              { value: "RESPONDER", label: "RESPONDER" },
            ]}
          />
          <ButtonPrimary
            label={`OPEN ${scenario.activeRole} WORKSPACE`}
            icon="home-2"
            onPress={() => openRoleWorkspace(scenario.activeRole)}
          />
        </View>

        <View style={styles.section}>
          <Text variant="labelUppercase">AUTHENTICATED STACK (COGNITO)</Text>
          {!auth.configured ? (
            <NoticeBanner
              variant="info"
              message="CONNECT A COGNITO STACK IN .ENV TO ENABLE LIVE SIGN-IN"
            />
          ) : null}
          {auth.status === "signed-in" ? (
            <View style={styles.btnStack}>
              {realHome ? (
                <ButtonSecondary
                  label="OPEN AUTHENTICATED WORKSPACE"
                  onPress={() => {
                    scenario.setUseMocks(false);
                    router.push(realHome);
                  }}
                />
              ) : null}
              <ButtonSecondary
                label="SIGN OUT"
                onPress={() => {
                  void auth.logout().catch(() => setError("Sign-out could not finish."));
                }}
              />
            </View>
          ) : (
            <ButtonSecondary
              label="SIGN IN WITH COGNITO"
              disabled={!auth.configured || busy || auth.status === "loading"}
              loading={busy}
              onPress={() => void signIn()}
            />
          )}
          {error ? <NoticeBanner variant="error" message={error} /> : null}
          {auth.status === "signed-in" && unavailable ? (
            <NoticeBanner variant="error" message="NO ACTIVE WORKSPACE ACCESS" />
          ) : null}
        </View>

        <View style={styles.section}>
          <ButtonSecondary
            label="DEV PANEL & DESIGN GALLERY"
            icon="test-tube"
            onPress={() => router.push("/dev/panel")}
          />
        </View>
      </ScrollView>
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingBottom: space.xl,
  },
  heroCard: {
    padding: space.md,
    gap: space.sm,
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surfaceAlt,
  },
  section: {
    padding: space.md,
    gap: space.sm,
  },
  btnStack: {
    gap: space.sm,
  },
});
