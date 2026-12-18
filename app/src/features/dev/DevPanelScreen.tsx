import type { ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { Role } from "@/auth/roleRouting";
import { DataGrid } from "@/components/domain/DataGrid";
import { ButtonSecondary } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { ToggleStrip } from "@/components/ui/Inputs";
import { GroupHeader } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { environment } from "@/config/environment";
import { resetMockState } from "@/mocks/transport";
import { useQueryClient } from "@tanstack/react-query";
import { useDevScenarioStore, type ForcedErrorMode } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";

export function DevPanelScreen(): ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();
  const scenario = useDevScenarioStore();

  const handleResetAll = async () => {
    resetMockState();
    scenario.resetScenario();
    await queryClient.invalidateQueries();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Strip label={`DEV PANEL · SCENARIO: ${scenario.scenarioName.toUpperCase()}`} mono />

      <DataGrid
        items={[
          { label: "TRANSPORT", value: scenario.useMocks ? "MOCKS" : "REAL API" },
          { label: "ROLE", value: scenario.activeRole },
          { label: "LATENCY", value: `${scenario.latencyMs} MS`, mono: true },
          { label: "FORCED FAULT", value: scenario.forcedError.toUpperCase() },
          { label: "API BASE", value: environment.apiUrl ?? "127.0.0.1:8000", mono: true },
          { label: "CONTRACT", value: "OPENAPI V0.2.0", mono: true },
        ]}
      />

      <GroupHeader label="ACTIVE ROLE (MOCK / DEMO MODE)" />
      <ChipStrip<Role>
        value={scenario.activeRole}
        onChange={(role) => scenario.setActiveRole(role)}
        options={[
          { value: "COMMUNITY", label: "COMMUNITY" },
          { value: "COORDINATOR", label: "COORDINATOR" },
          { value: "RESPONDER", label: "RESPONDER" },
        ]}
      />

      <ButtonSecondary
        label={`OPEN ${scenario.activeRole} CONSOLE`}
        onPress={() => {
          if (scenario.activeRole === "COMMUNITY") router.push("/community");
          else if (scenario.activeRole === "COORDINATOR") router.push("/coordinator");
          else router.push("/responder");
        }}
      />

      <GroupHeader label="TRANSPORT & GPS SIMULATION" />
      <ToggleStrip
        label="USE MOCK TRANSPORT"
        value={scenario.useMocks}
        onChange={scenario.setUseMocks}
      />
      <ToggleStrip
        label="FORCE GPS DENIED"
        value={scenario.gpsDenied}
        onChange={scenario.setGpsDenied}
      />

      <GroupHeader label="NETWORK LATENCY" />
      <ChipStrip<`${number}`>
        value={`${scenario.latencyMs}`}
        onChange={(v) => scenario.setLatencyMs(Number(v))}
        options={[
          { value: "0", label: "0 MS" },
          { value: "120", label: "120 MS" },
          { value: "1200", label: "1.2 S" },
        ]}
      />

      <GroupHeader label="FORCE NEXT FAULT" />
      <ChipStrip<ForcedErrorMode>
        scrollable
        value={scenario.forcedError}
        onChange={scenario.setForcedError}
        options={[
          { value: "none", label: "NONE" },
          { value: "409", label: "409 CONFLICT" },
          { value: "429", label: "429 LIMIT" },
          { value: "503", label: "503 DOWN" },
          { value: "timeout", label: "TIMEOUT" },
          { value: "offline", label: "OFFLINE" },
        ]}
      />

      <GroupHeader label="SCENARIO PRESETS (MAESTRO / DEMO)" />
      <View style={styles.btnGrid}>
        <ButtonSecondary
          testID={TEST_IDS.devScenarioBtn("stale-plan")}
          label="PRESET: STALE PLAN (409)"
          onPress={() => scenario.applyScenarioPreset("stale-plan")}
        />
        <ButtonSecondary
          testID={TEST_IDS.devScenarioBtn("gps-denied")}
          label="PRESET: GPS DENIED"
          onPress={() => scenario.applyScenarioPreset("gps-denied")}
        />
        <ButtonSecondary
          testID={TEST_IDS.devScenarioBtn("offline")}
          label="PRESET: OFFLINE"
          onPress={() => scenario.applyScenarioPreset("offline")}
        />
        <ButtonSecondary
          label="RESET MOCK DATA & FLAGS"
          icon="restart"
          onPress={() => void handleResetAll()}
        />
      </View>

      <GroupHeader label="DIAGNOSTIC SCREENS" />
      <View style={styles.btnGrid}>
        <ButtonSecondary
          label="DESIGN SYSTEM GALLERY (B15)"
          onPress={() => router.push("/dev/gallery")}
        />
        <ButtonSecondary
          label="MAP PERF BENCHMARK (D9)"
          onPress={() => router.push("/dev/perf-bench")}
        />
      </View>

      <NoticeBanner
        variant="info"
        message="DEV PANEL IS FOR DEMO AND TESTING · HIDDEN IN PRODUCTION RELEASE"
      />
    </ScrollView>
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
    paddingBottom: space.xl,
  },
  btnGrid: {
    gap: space.sm,
  },
});
