import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { ButtonPrimary, ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import {
  cancelSubscription,
  getPlanById,
  reactivateSubscription,
} from "@/features/subscription/plans";
import { useAppStore } from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function ManagePlanScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const subscription = useAppStore((s) => s.subscription);
  const setSubscription = useAppStore((s) => s.setSubscription);
  const plan = getPlanById(subscription.planId);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.managePlan")} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner variant="info" message={t("msg.allHelpFree")} />

        <View style={styles.card}>
          <Text variant="cardTitle">{t(plan.nameKey as never)}</Text>
          <Text variant="bodyMd" tone="muted">
            {subscription.status === "canceled"
              ? t("msg.planCanceled")
              : t("msg.planActive")}
          </Text>
        </View>

        <View style={styles.actions}>
          <ButtonPrimary
            label={t("btn.changePlan")}
            onPress={() => router.push("/subscription" as never)}
          />
          {subscription.planId !== "free" &&
          subscription.status === "active" ? (
            <ButtonSecondary
              label={t("btn.cancelPlan")}
              onPress={() => setSubscription(cancelSubscription(subscription))}
            />
          ) : null}
          {subscription.planId !== "free" &&
          subscription.status === "canceled" ? (
            <ButtonSecondary
              label={t("btn.continue")}
              onPress={() =>
                setSubscription(reactivateSubscription(subscription))
              }
            />
          ) : null}
        </View>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.md,
    gap: space.md,
    paddingBottom: space.xxl,
  },
  card: {
    gap: space.sm,
    padding: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.surfaceAlt2,
  },
  actions: {
    gap: space.sm,
  },
});
