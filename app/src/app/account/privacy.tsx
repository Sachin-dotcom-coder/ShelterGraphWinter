import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonSecondary } from "@/components/ui/Button";
import { Card, ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function PrivacyConsentScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const consentHistory = useAppStore((s) => s.consentHistory);
  const reset = useAppStore((s) => s.reset);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.privacyConsent")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="bodyMd">{t("msg.privacyLine1")}</Text>
          <Text variant="bodyMd">{t("msg.privacyLine2")}</Text>
          <Text variant="bodyMd">{t("msg.privacyLine3")}</Text>
        </Card>

        {consentHistory.map((item) => (
          <ListRow
            key={item.id}
            leadingIcon="shield-check"
            title={item.requestId.toUpperCase()}
            meta={item.timestamp}
          />
        ))}

        <NoticeBanner variant="info" message={t("msg.deleteAccountInfo")} />
        <ButtonSecondary
          label={t("btn.clearSavedData")}
          onPress={() => {
            reset("all");
            router.replace("/(auth)/welcome");
          }}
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
  card: {
    gap: space.sm,
  },
});
