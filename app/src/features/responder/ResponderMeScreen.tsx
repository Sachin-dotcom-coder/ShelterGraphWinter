import type { ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { useAuth } from "@/auth/AuthProvider";
import { useEffectiveSession } from "@/auth/RoleGate";
import { DataGrid } from "@/components/domain/DataGrid";
import { RoleChip } from "@/components/domain/MapLegend";
import { queryKeys } from "@/state/queryClient";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { color, space } from "@/theme/tokens";

export function ResponderMeScreen(): ReactElement {
  const router = useRouter();
  const auth = useAuth();
  const { membership, role, isMockMode } = useEffectiveSession();
  const assignments = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
  });

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.headerCard}>
          <Text variant="headlineLg">RESPONDER PROFILE</Text>
          <RoleChip role={role} />
        </View>

        <DataGrid
          items={[
            { label: "USER ID", value: membership?.id.toUpperCase() ?? "UNKNOWN", mono: true },
            {
              label: "WORKSPACE",
              value: membership?.workspaceId.toUpperCase() ?? "DEMO",
              mono: true,
            },
            {
              label: "ACTIVE ASSIGNMENTS",
              value: assignments.data ? String(assignments.data.length) : "UNAVAILABLE",
            },
            { label: "BUILD", value: isMockMode ? "0.1.0 · MOCK" : "0.1.0 · LIVE", mono: true },
          ]}
        />

        <View style={styles.statusWrap}>
          <NoticeBanner
            variant="info"
            message="AVAILABILITY IS MANAGED BY WORKSPACE DISPATCH IN MVP"
          />
        </View>

        <ButtonSecondary
          label="SWITCH ROLE / DEV PANEL"
          icon="test-tube"
          onPress={() => router.push("/dev/panel")}
        />

        {auth.status === "signed-in" ? (
          <ButtonSecondary label="SIGN OUT" onPress={() => void auth.logout()} />
        ) : null}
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
    padding: space.md,
    gap: space.md,
  },
  headerCard: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusWrap: {
    gap: space.sm,
  },
});
