import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonSecondary } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { space } from "@/theme/tokens";

export default function RequestAccessScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <PaperBackground>
      <TopAppBar title={t("title.requestAccess")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Icon name="info" size={28} colorToken="atmosphericInk" />
          <Text variant="headlineMd">{t("msg.requestAccessBody")}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.requestAccessSub")}
          </Text>
          <Text variant="dataSm" tone="muted">
            {t("hint.contactPlaceholder")}
          </Text>
          <ButtonSecondary label={t("btn.back")} onPress={() => router.back()} />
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
    alignItems: "flex-start",
  },
});
