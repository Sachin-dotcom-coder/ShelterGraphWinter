import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { ButtonPrimary, ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Text } from "@/components/ui/Text";
import { PLANS } from "@/features/subscription/plans";
import { type BillingPeriod, useAppStore } from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function SubscriptionPlansScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const currentPlanId = useAppStore((s) => s.subscription.planId);
  const [billing, setBilling] = useState<BillingPeriod>("monthly");

  return (
    <PaperBackground>
      <TopAppBar title={t("title.plans")} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner variant="info" message={t("msg.allHelpFree")} />

        <ChipStrip<BillingPeriod>
          value={billing}
          onChange={setBilling}
          options={[
            { value: "monthly", label: t("label.monthly") },
            { value: "yearly", label: t("label.yearly") },
          ]}
        />

        {billing === "yearly" ? (
          <Text variant="caption" tone="muted" align="center">
            {t("label.twoMonthsFree")}
          </Text>
        ) : null}

        <View style={styles.list}>
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentPlanId;
            const price =
              billing === "yearly" ? plan.yearlyPriceInr : plan.monthlyPriceInr;
            const priceLabel =
              price === 0
                ? "₹0"
                : billing === "yearly"
                  ? `₹${price}/yr`
                  : `₹${price}/mo`;

            return (
              <View key={plan.id} style={styles.card}>
                <View style={styles.headerRow}>
                  <Text variant="cardTitle">{t(plan.nameKey as never)}</Text>
                  {isCurrent ? (
                    <Text variant="caption" tone="primary">
                      {t("label.currentPlan")}
                    </Text>
                  ) : null}
                </View>

                <Text variant="displayMd">{priceLabel}</Text>

                <View style={styles.features}>
                  {plan.features.map((featKey) => (
                    <Text key={featKey} variant="bodyMd" tone="muted">
                      {`• ${t(featKey as never)}`}
                    </Text>
                  ))}
                </View>

                <View style={styles.actions}>
                  {isCurrent ? (
                    <ButtonSecondary
                      label={t("title.managePlan")}
                      onPress={() => router.push("/subscription/manage" as never)}
                    />
                  ) : (
                    <ButtonPrimary
                      label={t("btn.choosePlan")}
                      onPress={() =>
                        router.push({
                          pathname: "/subscription/plan/[id]" as never,
                          params: { id: plan.id, billing },
                        })
                      }
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>

        <ButtonSecondary
          label={t("title.alertAreas")}
          onPress={() => router.push("/subscription/alerts" as never)}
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
  list: {
    gap: space.md,
  },
  card: {
    gap: space.sm,
    padding: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.surfaceAlt2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  features: {
    gap: space.xs,
    marginVertical: space.xs,
  },
  actions: {
    marginTop: space.xs,
  },
});
