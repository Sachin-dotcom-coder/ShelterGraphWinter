import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function OnboardingNeedsScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const needs = useAppStore((s) => s.profile.needs);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);

  const goNext = () => {
    setOnboardingStep("privacy");
    router.push("/(onboarding)/privacy");
  };

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.onboardingNeeds")}
        onBack={() => router.back()}
        rightAction={<ButtonText label={t("btn.skip")} onPress={goNext} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner variant="info" message={t("msg.savedPhoneOnly")} />
        <ChipStrip
          mode="multi"
          value={needs}
          onChange={(next) => updateProfile({ needs: next })}
          options={[
            { value: "family", label: t("label.family"), icon: "users-three" },
            { value: "wheelchair", label: t("label.accessible"), icon: "wheelchair" },
            { value: "medical", label: t("label.medical"), icon: "first-aid" },
            { value: "women", label: t("label.women"), icon: "gender-female" },
          ]}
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
