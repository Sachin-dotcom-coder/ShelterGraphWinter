import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonSecondary } from "@/components/ui/Button";
import { ToggleStrip } from "@/components/ui/Inputs";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function SettingsNotificationsScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const notif = useAppStore((s) => s.prefs.notif);
  const updateNotifPrefs = useAppStore((s) => s.updateNotifPrefs);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.onboardingNotif")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner variant="info" message={t("hint.inAppAlertsOnly")} />
        <ToggleStrip
          label={t("label.requestUpdates")}
          value={notif.requestUpdates}
          onChange={(requestUpdates) => updateNotifPrefs({ requestUpdates })}
        />
        <ToggleStrip
          label={t("label.assignmentUpdates")}
          value={notif.assignmentUpdates}
          onChange={(assignmentUpdates) => updateNotifPrefs({ assignmentUpdates })}
        />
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
        <ButtonSecondary
          label={t("btn.openSystemSettings")}
          onPress={() => void Linking.openSettings()}
        />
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
