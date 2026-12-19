import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { Role } from "@/auth/roleRouting";
import { DataGrid } from "@/components/domain/DataGrid";
import { ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { ToggleStrip } from "@/components/ui/Inputs";
import { Card, GroupHeader } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { formatRecentErrorsText, getRecentErrors } from "@/lib/logger";
import { resetMockState } from "@/mocks/transport";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguageStore } from "@/state/languageStore";
import { useDevScenarioStore, type ForcedErrorMode } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { space } from "@/theme/tokens";

const ROLE_KEY_MAP: Record<Role, string> = {
  COMMUNITY: "role.community",
  COORDINATOR: "role.coordinator",
  RESPONDER: "role.responder",
};

export function DevPanelScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const scenario = useDevScenarioStore();
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const pseudoLocale = useLanguageStore((s) => s.pseudoLocale);
  const setPseudoLocale = useLanguageStore((s) => s.setPseudoLocale);
  const [showErrors, setShowErrors] = useState(false);
  const recentErrors = getRecentErrors();

  const handleResetAll = async () => {
    resetMockState();
    scenario.resetScenario();
    await queryClient.invalidateQueries();
  };

  return (
    <PaperBackground>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Strip label={`${t("title.devPanel")} · ${scenario.scenarioName.toUpperCase()}`} mono />

        <DataGrid
          items={[
            {
              label: t("label.mode"),
              value: scenario.useMocks ? t("label.demoData") : t("label.liveApi"),
            },
            { label: t("label.activeRole"), value: t(ROLE_KEY_MAP[scenario.activeRole]) },
            { label: t("label.latency"), value: `${scenario.latencyMs} MS`, mono: true },
            { label: t("label.forcedFault"), value: scenario.forcedError.toUpperCase() },
            {
              label: t("label.workspace"),
              value: environment.apiUrl ?? t("label.demoData"),
              mono: Boolean(environment.apiUrl),
            },
          ]}
        />

        <GroupHeader label={t("label.activeRole")} />
        <ChipStrip<Role>
          value={scenario.activeRole}
          onChange={(role) => scenario.setActiveRole(role)}
          options={[
            { value: "COMMUNITY", label: t("role.community") },
            { value: "COORDINATOR", label: t("role.coordinator") },
            { value: "RESPONDER", label: t("role.responder") },
          ]}
        />

        <ButtonSecondary
          label={t("btn.openRole", { role: t(ROLE_KEY_MAP[scenario.activeRole]) })}
          onPress={() => {
            if (scenario.activeRole === "COMMUNITY") router.push("/community");
            else if (scenario.activeRole === "COORDINATOR") router.push("/coordinator");
            else router.push("/responder");
          }}
        />

        <GroupHeader label={t("label.language")} />
        <ChipStrip<"en" | "hi">
          value={lang}
          onChange={(next) => void setLanguage(next)}
          options={[
            { value: "en", label: "EN" },
            { value: "hi", label: "हिं" },
          ]}
        />
        <ToggleStrip
          label={t("label.pseudoLocale")}
          value={pseudoLocale}
          onChange={(next) => void setPseudoLocale(next)}
        />

        <GroupHeader label={t("label.demoConsole")} />
        <ToggleStrip
          label={t("label.useMocks")}
          value={scenario.useMocks}
          onChange={scenario.setUseMocks}
        />
        <ToggleStrip
          label={t("label.forceGpsDenied")}
          value={scenario.gpsDenied}
          onChange={scenario.setGpsDenied}
        />

        <GroupHeader label={t("label.latency")} />
        <ChipStrip<`${number}`>
          value={`${scenario.latencyMs}`}
          onChange={(v) => scenario.setLatencyMs(Number(v))}
          options={[
            { value: "0", label: t("label.msValue", { value: 0 }) },
            { value: "120", label: t("label.msValue", { value: 120 }) },
            { value: "1200", label: t("label.secValue", { value: 1.2 }) },
          ]}
        />

        <GroupHeader label={t("label.forcedFault")} />
        <ChipStrip<ForcedErrorMode>
          scrollable
          value={scenario.forcedError}
          onChange={scenario.setForcedError}
          options={[
            { value: "none", label: t("label.none") },
            { value: "409", label: "409" },
            { value: "429", label: "429" },
            { value: "503", label: "503" },
            { value: "timeout", label: t("label.timeout") },
            { value: "offline", label: t("label.offline") },
          ]}
        />

        <GroupHeader label={t("label.developerOptions")} />
        <View style={styles.btnGrid}>
          <ButtonSecondary
            testID={TEST_IDS.devScenarioBtn("stale-plan")}
            label={t("btn.stalePreset")}
            onPress={() => scenario.applyScenarioPreset("stale-plan")}
          />
          <ButtonSecondary
            testID={TEST_IDS.devScenarioBtn("gps-denied")}
            label={t("btn.gpsOffPreset")}
            onPress={() => scenario.applyScenarioPreset("gps-denied")}
          />
          <ButtonSecondary
            testID={TEST_IDS.devScenarioBtn("offline")}
            label={t("label.offline")}
            onPress={() => scenario.applyScenarioPreset("offline")}
          />
          <ButtonSecondary
            label={t("btn.resetAll")}
            icon="restart"
            onPress={() => void handleResetAll()}
          />
        </View>

        <GroupHeader label={t("title.gallery")} />
        <View style={styles.btnGrid}>
          <ButtonSecondary
            label={t("btn.openGallery")}
            onPress={() => router.push("/dev/gallery")}
          />
          <ButtonSecondary
            label={t("btn.openBenchmark")}
            onPress={() => router.push("/dev/perf-bench")}
          />
        </View>

        <NoticeBanner variant="info" message={t("msg.devPanelWarning")} />

        <GroupHeader label={t("label.recentErrors")} />
        <Card compact>
          <Text variant="dataSm">{String(recentErrors.length)}</Text>
          <ButtonText label={t("btn.copyDetails")} onPress={() => setShowErrors((prev) => !prev)} />
          {showErrors ? (
            <Text variant="dataSm" tone="muted" selectable>
              {formatRecentErrorsText() || t("label.none")}
            </Text>
          ) : null}
        </Card>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    padding: space.gutter,
    gap: space.md,
    paddingBottom: space.xxl,
  },
  btnGrid: {
    gap: space.sm,
  },
});
