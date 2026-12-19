import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { useAppStore } from "@/state/appStore";
import { useLanguageStore } from "@/state/languageStore";
import { space } from "@/theme/tokens";

export default function SettingsLanguageScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const updatePrefs = useAppStore((s) => s.updatePrefs);

  return (
    <PaperBackground>
      <TopAppBar title={t("label.language")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ChipStrip<"en" | "hi">
          value={lang}
          onChange={(next) => {
            void setLanguage(next);
            updatePrefs({ language: next });
          }}
          options={[
            { value: "en", label: "English" },
            { value: "hi", label: "हिन्दी" },
          ]}
        />
        <Card style={styles.card}>
          <Text variant="headlineMd">{t("title.app")}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("title.welcomeTagline")}
          </Text>
        </Card>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.md,
  },
  card: {
    gap: space.xs,
  },
});
