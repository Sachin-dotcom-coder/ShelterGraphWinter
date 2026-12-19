import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Inputs";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function OnboardingPrivacyScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);
  const [agreed, setAgreed] = useState(false);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.onboardingPrivacy")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="bodyMd">{t("msg.privacyLine1")}</Text>
          <Text variant="bodyMd">{t("msg.privacyLine2")}</Text>
          <Text variant="bodyMd">{t("msg.privacyLine3")}</Text>
        </Card>
        <Checkbox label={t("label.iUnderstand")} checked={agreed} onChange={setAgreed} />
        <ButtonPrimary
          label={t("btn.continue")}
          disabled={!agreed}
          onPress={() => {
            setOnboardingStep("done");
            router.push("/(onboarding)/done");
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
