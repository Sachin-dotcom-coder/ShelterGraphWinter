import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { space } from "@/theme/tokens";

export default function SettingsLegalScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <PaperBackground>
      <TopAppBar title={t("title.legal")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="bodyMd">{t("legal.disclaimerFull")}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.aiDisclosure")}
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
    gap: space.md,
  },
});
