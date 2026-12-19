import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary, ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { getForegroundFix } from "@/location/foreground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function OnboardingLocationScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const guestMode = useAppStore((s) => s.guestMode);
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);
  const skipStep = useAppStore((s) => s.skipOnboardingStep);
  const [status, setStatus] = useState<string | null>(null);

  const goNext = () => {
    const next = guestMode ? "/(onboarding)/privacy" : "/(onboarding)/notifications";
    setOnboardingStep(guestMode ? "privacy" : "notifications");
    router.push(next);
  };

  const handleAllow = async () => {
    const res = await getForegroundFix(5000);
    setStatus(res.status);
    if (res.status === "available") goNext();
  };

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.onboardingLocation")}
        onBack={() => router.back()}
        rightAction={
          <ButtonText
            label={t("btn.skip")}
            onPress={() => {
              skipStep("location");
              goNext();
            }}
          />
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Icon name="map-pin" size={28} colorToken="primaryStrong" />
          <Text variant="headlineMd">{t("title.onboardingLocation")}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.onbLocation")}
          </Text>
          {status === "denied" ? (
            <NoticeBanner
              variant="stale"
              message={t("msg.gpsDenied")}
              actionLabel={t("btn.openSystemSettings")}
              onAction={() => void Linking.openSettings()}
            />
          ) : null}
          <ButtonPrimary label={t("btn.allow")} onPress={() => void handleAllow()} />
          <ButtonSecondary
            label={t("btn.notNow")}
            onPress={() => {
              skipStep("location");
              goNext();
            }}
          />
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
