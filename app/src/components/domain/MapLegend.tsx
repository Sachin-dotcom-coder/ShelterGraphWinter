import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { Badge } from "@/components/ui/Badges";
import type { RoleLabel } from "@/components/ui/NavigationChrome";
import { Text } from "@/components/ui/Text";
import { color, radius, space } from "@/theme/tokens";

export function MapLegend({
  collapsed = false,
  onToggle,
  testID,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  testID?: string;
}): ReactElement {
  const { t } = useTranslation();
  const inner = (
    <View testID={testID} style={styles.legend}>
      <View style={styles.row}>
        <View style={styles.solidSample} />
        <Text variant="caption" tone="navy">
          {t("label.route")}
        </Text>
      </View>
      <View style={styles.row}>
        <View style={styles.dashedSample} />
        <Text variant="caption" tone="navy">
          {t("label.estimate")}
        </Text>
      </View>
      <View style={styles.row}>
        <View style={styles.closedSample} />
        <Text variant="caption" tone="navy">
          {t("label.closed")}
        </Text>
      </View>
      {!collapsed ? (
        <Text variant="caption" tone="muted">
          {t("label.approximate")}
        </Text>
      ) : null}
    </View>
  );

  if (!onToggle) return inner;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t("btn.details")} onPress={onToggle}>
      {inner}
    </Pressable>
  );
}

export function RoleChip({ role, testID }: { role: RoleLabel; testID?: string }): ReactElement {
  return <Badge label={role} testID={testID} accessibilityLabel={role} />;
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.md,
    backgroundColor: color.ice,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  solidSample: {
    width: 18,
    height: 2,
    backgroundColor: color.navy,
  },
  dashedSample: {
    width: 18,
    height: 2,
    borderTopWidth: 2,
    borderColor: color.navy,
    borderStyle: "dashed",
  },
  closedSample: {
    width: 14,
    height: 10,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.sm,
  },
});
