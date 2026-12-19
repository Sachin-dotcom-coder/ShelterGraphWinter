import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ToggleStrip } from "@/components/ui/Inputs";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function SettingsAccessibilityScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const prefs = useAppStore((s) => s.prefs);
  const updatePrefs = useAppStore((s) => s.updatePrefs);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.accessibility")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ToggleStrip
          label={t("label.largerText")}
          value={prefs.largerText}
          onChange={(largerText) => updatePrefs({ largerText })}
        />
        <ToggleStrip
          label={t("label.reduceMotion")}
          value={prefs.reduceMotion}
          onChange={(reduceMotion) => updatePrefs({ reduceMotion })}
        />
        <ToggleStrip
          label={t("label.dataSaver")}
          value={prefs.dataSaver}
          onChange={(dataSaver) => updatePrefs({ dataSaver })}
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
