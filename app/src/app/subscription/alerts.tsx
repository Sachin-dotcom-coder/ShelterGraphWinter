import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { ButtonPrimary, ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { requiresEntitlement } from "@/features/subscription/plans";
import { useAppStore } from "@/state/appStore";
import { color, radius, space } from "@/theme/tokens";

export default function AlertAreasScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const planId = useAppStore((s) => s.subscription.planId);
  const alertAreas = useAppStore((s) => s.alertAreas);
  const addAlertArea = useAppStore((s) => s.addAlertArea);
  const removeAlertArea = useAppStore((s) => s.removeAlertArea);

  const entitlement = requiresEntitlement("alertAreas", planId);
  const limit = entitlement.limit ?? 1;
  const canAdd = alertAreas.length < limit;

  const handleAdd = () => {
    if (!canAdd) return;
    addAlertArea({
      id: `area-${Date.now()}`,
      name: `Zone ${alertAreas.length + 1}`,
      radiusKm: 3,
      severity: "info",
    });
  };

  return (
    <PaperBackground>
      <TopAppBar title={t("title.alertAreas")} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <NoticeBanner variant="info" message={t("hint.inAppAlertsOnly")} />
        <Text variant="caption" tone="muted">
          {`${alertAreas.length} / ${limit}`}
        </Text>

        {alertAreas.length === 0 ? (
          <View style={styles.card}>
            <Text variant="cardTitle">{t("title.noAlerts")}</Text>
            <Text variant="bodyMd" tone="muted">
              {t("msg.noAlerts")}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {alertAreas.map((area) => (
              <View key={area.id} style={styles.row}>
                <View style={styles.rowText}>
                  <Text variant="cardTitle">{area.name}</Text>
                  <Text variant="caption" tone="muted">
                    {`${area.radiusKm} km`}
                  </Text>
                </View>
                <ButtonSecondary
                  label={t("btn.remove")}
                  onPress={() => removeAlertArea(area.id)}
                />
              </View>
            ))}
          </View>
        )}

        {canAdd ? (
          <ButtonPrimary label={t("btn.addArea")} onPress={handleAdd} />
        ) : (
          <ButtonSecondary
            label={t("btn.changePlan")}
            onPress={() => router.push("/subscription" as never)}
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
  list: {
    gap: space.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    padding: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.surfaceAlt2,
  },
  rowText: {
    flex: 1,
    gap: space.xs,
  },
});
