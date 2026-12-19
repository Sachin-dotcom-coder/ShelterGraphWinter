import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { ToggleStrip } from "@/components/ui/Inputs";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { useDevScenarioStore } from "@/state/stores";
import { space } from "@/theme/tokens";

export default function OnboardingNotificationsScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const role = useDevScenarioStore((s) => s.activeRole);
  const notif = useAppStore((s) => s.prefs.notif);
  const updateNotifPrefs = useAppStore((s) => s.updateNotifPrefs);
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);

  const goNext = () => {
    const needsStep = role === "COMMUNITY";
    setOnboardingStep(needsStep ? "needs" : "privacy");
    router.push(needsStep ? "/(onboarding)/needs" : "/(onboarding)/privacy");
  };

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.onboardingNotif")}
        onBack={() => router.back()}
        rightAction={<ButtonText label={t("btn.skip")} onPress={goNext} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner variant="info" message={t("hint.inAppAlertsOnly")} />
        <ToggleStrip
          label={t("label.requestUpdates")}
          value={notif.requestUpdates}
          onChange={(requestUpdates) => updateNotifPrefs({ requestUpdates })}
        />
        {role === "RESPONDER" ? (
          <ToggleStrip
            label={t("label.assignmentUpdates")}
            value={notif.assignmentUpdates}
            onChange={(assignmentUpdates) => updateNotifPrefs({ assignmentUpdates })}
          />
        ) : null}
        <ToggleStrip
          label={t("label.coldWaveAlerts")}
          value={notif.coldWave}
          onChange={(coldWave) => updateNotifPrefs({ coldWave })}
        />
        <ToggleStrip
          label={t("label.shelterClosures")}
          value={notif.closures}
          onChange={(closures) => updateNotifPrefs({ closures })}
        />
        <ButtonPrimary label={t("btn.next")} icon="arrow-right" onPress={goNext} />
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.md,
  },
});
