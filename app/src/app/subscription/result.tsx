import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { ButtonPrimary, ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { getPlanById } from "@/features/subscription/plans";
import type { PlanId } from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function SubscriptionResultScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string; id?: string }>();
  const isSuccess = params.status !== "failed";
  const plan = getPlanById((params.id ?? "supporter") as PlanId);

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.plans")}
        onBack={() => router.replace("/subscription/manage" as never)}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner
          variant={isSuccess ? "info" : "error"}
          message={isSuccess ? t("msg.planActive") : t("msg.paymentFailed")}
        />
        <View style={styles.card}>
          <Text variant="cardTitle">{t(plan.nameKey as never)}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.demoPayment")}
          </Text>
        </View>
        <ButtonPrimary
          label={t("btn.done")}
          onPress={() => router.replace("/subscription/manage" as never)}
        />
        <ButtonSecondary
          label={t("btn.back")}
          onPress={() => router.replace("/subscription" as never)}
        />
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
});
