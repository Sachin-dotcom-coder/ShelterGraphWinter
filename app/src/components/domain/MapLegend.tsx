import type { ReactElement } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Badge } from "@/components/ui/Badges";
import { Text } from "@/components/ui/Text";
import { color, space } from "@/theme/tokens";
import type { RoleLabel } from "@/components/ui/NavigationChrome";

export function MapLegend({
  collapsed = false,
  onToggle,
  testID,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  testID?: string;
}): ReactElement {
  const inner = (
    <View testID={testID} style={styles.legend}>
      <View style={styles.row}>
        <View style={styles.solidSample} />
        <Text variant="caption">ROUTE</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.dashedSample} />
        <Text variant="caption">ESTIMATE</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.closedSample} />
        <Text variant="caption">CLOSED</Text>
      </View>
      {!collapsed ? (
        <Text variant="caption" tone="muted">
          GRID: COARSE
        </Text>
      ) : null}
    </View>
  );

  if (!onToggle) return inner;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle map legend" onPress={onToggle}>
      {inner}
    </Pressable>
  );
}

export function RoleChip({ role, testID }: { role: RoleLabel; testID?: string }): ReactElement {
  return <Badge label={role} testID={testID} accessibilityLabel={`Active role: ${role}`} />;
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.md,
    backgroundColor: color.surfaceMuted,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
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
    backgroundColor: color.onSurface,
  },
  dashedSample: {
    width: 18,
    height: 2,
    borderTopWidth: 2,
    borderColor: color.onSurface,
    borderStyle: "dashed",
  },
  closedSample: {
    width: 12,
    height: 12,
    backgroundColor: color.onSurface,
    borderWidth: 1,
    borderColor: color.border,
  },
});
