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
import type { BillingPeriod, PlanId } from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function PlanDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; billing?: string }>();
  const planId = (params.id ?? "supporter") as PlanId;
  const billing: BillingPeriod =
    params.billing === "yearly" ? "yearly" : "monthly";
  const plan = getPlanById(planId);
  const price =
    billing === "yearly" ? plan.yearlyPriceInr : plan.monthlyPriceInr;
  const priceLabel =
    price === 0
      ? "₹0"
      : billing === "yearly"
        ? `₹${price}/yr`
        : `₹${price}/mo`;

  return (
    <PaperBackground>
      <TopAppBar
        title={t(plan.nameKey as never)}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner variant="info" message={t("msg.allHelpFree")} />

        <View style={styles.card}>
          <Text variant="cardTitle">{t(plan.nameKey as never)}</Text>
          <Text variant="displayMd">{priceLabel}</Text>
          <View style={styles.features}>
            {plan.features.map((featKey) => (
              <Text key={featKey} variant="bodyMd" tone="muted">
                {`• ${t(featKey as never)}`}
              </Text>
            ))}
          </View>
        </View>

        {plan.id === "free" ? (
          <ButtonSecondary
            label={t("btn.back")}
            onPress={() => router.back()}
          />
        ) : (
          <ButtonPrimary
            label={t("btn.continue")}
            onPress={() =>
              router.push({
                pathname: "/subscription/checkout" as never,
                params: { id: plan.id, billing },
              })
            }
          />
        )}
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
  features: {
    gap: space.xs,
    marginTop: space.xs,
  },
});
