import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { useDevScenarioStore } from "@/state/stores";
import { space } from "@/theme/tokens";

export default function OnboardingHowScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const role = useDevScenarioStore((s) => s.activeRole);
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);

  const items =
    role === "COORDINATOR"
      ? [
          { icon: "list-checks" as const, key: "msg.howCoord1" },
          { icon: "path" as const, key: "msg.howCoord2" },
          { icon: "shield-check" as const, key: "msg.howCoord3" },
        ]
      : role === "RESPONDER"
        ? [
            { icon: "bus" as const, key: "msg.howResp1" },
            { icon: "check-circle" as const, key: "msg.howResp2" },
            { icon: "map-pin" as const, key: "msg.howResp3" },
          ]
        : [
            { icon: "house-line" as const, key: "msg.howCommunity1" },
            { icon: "hand-heart" as const, key: "msg.howCommunity2" },
            { icon: "list-checks" as const, key: "msg.howCommunity3" },
          ];

  const goNext = () => {
    setOnboardingStep("location");
    router.push("/(onboarding)/location");
  };

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.onboardingHow")}
        onBack={() => router.back()}
        rightAction={<ButtonText label={t("btn.skip")} onPress={goNext} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {items.map((item) => (
          <ListRow key={item.key} leadingIcon={item.icon} title={t(item.key)} />
        ))}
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
