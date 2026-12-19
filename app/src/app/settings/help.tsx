import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { space } from "@/theme/tokens";

export default function SettingsHelpScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();

  const faqs = ["msg.faqHelp", "msg.faqLocation", "msg.faqWaiting", "msg.faqReserved"];

  return (
    <PaperBackground>
      <TopAppBar title={t("title.help")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner variant="error" message={t("msg.emergencyAdvice")} />
        {faqs.map((key) => (
          <Card key={key} compact>
            <Text variant="bodyMd">{t(key)}</Text>
          </Card>
        ))}
        <Text variant="dataSm" tone="muted">
          {t("hint.contactPlaceholder")}
        </Text>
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
