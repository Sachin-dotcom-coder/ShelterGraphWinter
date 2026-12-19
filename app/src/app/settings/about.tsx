import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonSecondary } from "@/components/ui/Button";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { space } from "@/theme/tokens";

export default function SettingsAboutScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const [taps, setTaps] = useState(0);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.about")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="headlineMd">{t("title.app")}</Text>
          <Pressable onPress={() => setTaps((n) => n + 1)}>
            <Text variant="dataSm" tone="muted">
              v1.0.0
            </Text>
          </Pressable>
          <Text variant="dataSm" tone="muted">
            {environment.useMocks ? t("label.demoData") : t("label.liveApi")}
          </Text>
          {taps >= 7 ? <NoticeBanner variant="info" message={t("msg.developerOn")} /> : null}
        </Card>
        <ButtonSecondary
          label={t("btn.replayIntro")}
          onPress={() => router.push("/(intro)?replay=1")}
        />
        <Card style={styles.card}>
          <Text variant="labelMd">{t("label.credits")}</Text>
          {/* eslint-disable-next-line i18next/no-literal-string -- Third-party names are proper nouns. */}
          <Text variant="captionItalic" tone="muted">
            OpenStreetMap · OpenFreeMap · MapLibre · Phosphor Icons · Fraunces · Inter · Noto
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
