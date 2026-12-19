import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { ButtonPrimary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { getPlanById, subscribe } from "@/features/subscription/plans";
import {
  type BillingPeriod,
  type PlanId,
  useAppStore,
} from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function CheckoutDemoScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; billing?: string }>();
  const setSubscription = useAppStore((s) => s.setSubscription);
  const [agreed, setAgreed] = useState(false);

  const planId = (params.id ?? "supporter") as PlanId;
  const billing: BillingPeriod =
    params.billing === "yearly" ? "yearly" : "monthly";
  const plan = getPlanById(planId);
  const price =
    billing === "yearly" ? plan.yearlyPriceInr : plan.monthlyPriceInr;
  const priceLabel = billing === "yearly" ? `₹${price}/yr` : `₹${price}/mo`;

  const handlePayDemo = () => {
    if (!agreed) return;
    const next = subscribe(plan.id, billing);
    setSubscription(next);
    router.replace({
      pathname: "/subscription/result" as never,
      params: { status: "success", id: plan.id },
    });
  };

  return (
    <PaperBackground>
      <TopAppBar
        title={t("title.checkoutDemo")}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner variant="disclaimer" message={t("msg.demoPayment")} />

        <View style={styles.card}>
          <Text variant="cardTitle">{t(plan.nameKey as never)}</Text>
          <Text variant="displayMd">{priceLabel}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.allHelpFree")}
          </Text>
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed((prev) => !prev)}
          style={styles.checkboxRow}
        >
          <View
            style={[
              styles.checkbox,
              agreed ? styles.checkboxChecked : undefined,
            ]}
          />
          <Text variant="bodyMd">{t("label.iUnderstand")}</Text>
        </Pressable>

        <ButtonPrimary
          label={t("btn.payDemo")}
          disabled={!agreed}
          onPress={handlePayDemo}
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
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: color.surfaceAlt2,
    backgroundColor: color.surface,
  },
  checkboxChecked: {
    backgroundColor: color.primaryStrong,
    borderColor: color.primaryStrong,
  },
});
