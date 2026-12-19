import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { roleHome } from "@/auth/roleRouting";
import { ButtonPrimary } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { useAppStore } from "@/state/appStore";
import { useDevScenarioStore } from "@/state/stores";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export default function OnboardingDoneScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const guestMode = useAppStore((s) => s.guestMode);
  const activeRole = useDevScenarioStore((s) => s.activeRole);

  const handleFinish = () => {
    completeOnboarding();
    if (guestMode) {
      router.replace("/community");
      return;
    }
    const target = roleHome(activeRole);
    router.replace(target ?? "/community");
  };

  return (
    <PaperBackground>
      <View style={styles.container}>
        <View style={[styles.washWrap, getElevationStyle("ring")]}>
          <WatercolorWash size={96}>
            <Icon name="check-circle" size={36} colorToken="surface" />
          </WatercolorWash>
        </View>
        <Text variant="displayMd" align="center">
          {t("title.onboardingDone")}
        </Text>
        <ButtonPrimary label={t("btn.continue")} onPress={handleFinish} />
      </View>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: space.gutter,
    gap: space.lg,
  },
  washWrap: {
    borderRadius: radius.full,
  },
});
