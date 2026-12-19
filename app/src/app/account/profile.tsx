import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { Badge } from "@/components/ui/Badges";
import { ButtonPrimary, ButtonSecondary } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card, ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { getPlanById } from "@/features/subscription/plans";
import { useAppStore } from "@/state/appStore";
import { useDevScenarioStore } from "@/state/stores";
import { space } from "@/theme/tokens";

export default function ProfileScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const auth = useAuth();
  const profile = useAppStore((s) => s.profile);
  const guestMode = useAppStore((s) => s.guestMode);
  const subscription = useAppStore((s) => s.subscription);
  const savedCount = useAppStore((s) => s.savedShelterIds.length);
  const reset = useAppStore((s) => s.reset);
  const activeRole = useDevScenarioStore((s) => s.activeRole);
  const plan = getPlanById(subscription.planId);

  const handleSignOut = () => {
    reset("session");
    void auth.logout().catch(() => undefined);
    router.replace("/(auth)/welcome");
  };

  return (
    <PaperBackground>
      <TopAppBar title={t("title.profile")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {guestMode ? (
          <Card style={styles.heroCard}>
            <Text variant="headlineMd">{t("label.guest")}</Text>
            <Text variant="bodyMd" tone="muted">
              {t("msg.guestBanner")}
            </Text>
            <ButtonPrimary label={t("btn.signIn")} onPress={() => router.push("/(auth)/login")} />
          </Card>
        ) : (
          <Card style={styles.heroCard}>
            <WatercolorWash size={72}>
              <Icon name="user" size={32} colorToken="surface" />
            </WatercolorWash>
            <Text variant="displayMd">
              {profile.displayName || t("role.community")}
            </Text>
            <View style={styles.badges}>
              <Badge label={activeRole} pillTone="atmospheric" />
              <Badge label={t(plan.nameKey)} pillTone="positive" />
            </View>
            <Text variant="dataSm" tone="muted">
              {`${t("title.savedShelters")}: ${savedCount}`}
            </Text>
          </Card>
        )}

        <ListRow
          leadingIcon="user"
          title={t("title.editProfile")}
          onPress={() => router.push("/account/edit")}
        />
        <ListRow
          leadingIcon="list-checks"
          title={t("title.myRequests")}
          onPress={() => router.push("/account/my-requests")}
        />
        <ListRow
          leadingIcon="house-line"
          title={t("title.savedShelters")}
          meta={String(savedCount)}
          onPress={() => router.push("/account/saved")}
        />
        <ListRow
          leadingIcon="shield-check"
          title={t("title.privacyConsent")}
          onPress={() => router.push("/account/privacy")}
        />
        <ListRow
          leadingIcon="funnel"
          title={t("title.settings")}
          onPress={() => router.push("/settings")}
        />
        <ListRow
          leadingIcon="hand-heart"
          title={t("title.plans")}
          meta={t(plan.nameKey)}
          onPress={() => router.push("/subscription")}
        />

        <ButtonSecondary label={t("btn.signOut")} onPress={handleSignOut} />
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.sm,
    paddingBottom: space.xxl,
  },
  heroCard: {
    alignItems: "center",
    gap: space.sm,
    marginBottom: space.sm,
  },
  badges: {
    flexDirection: "row",
    gap: space.xs,
  },
});
