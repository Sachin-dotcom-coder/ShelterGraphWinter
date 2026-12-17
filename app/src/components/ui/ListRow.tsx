import type { ReactElement, ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, space } from "@/theme/tokens";
import { Icon } from "./Icon";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export interface ListRowProps {
  title: string;
  meta?: string;
  leadingIcon?: SolarIconName;
  leadingSlot?: ReactNode;
  trailingSlot?: ReactNode;
  selected?: boolean;
  hatched?: boolean;
  dashedBorder?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function ListRow({
  title,
  meta,
  leadingIcon,
  leadingSlot,
  trailingSlot,
  selected = false,
  dashedBorder = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  testID,
  style,
}: ListRowProps): ReactElement {
  const inner = (pressed: boolean) => (
    <View
      style={[
        styles.row,
        selected ? styles.rowSelected : pressed ? styles.rowPressed : styles.rowDefault,
        dashedBorder ? styles.dashed : undefined,
        style,
      ]}
    >
      {leadingSlot}
      {leadingIcon ? (
        <View style={[styles.iconTile, selected ? styles.iconTileSelected : undefined]}>
          <Icon
            name={leadingIcon}
            variant={selected ? "bold" : "linear"}
            size={20}
            colorToken={selected ? "surface" : "onSurface"}
          />
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="cardTitle" tone={selected ? "inverse" : "default"} numberOfLines={2}>
          {title}
        </Text>
        {meta ? (
          <Text variant="caption" tone={selected ? "inverse" : "muted"} numberOfLines={2}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailingSlot ? <View style={styles.trailing}>{trailingSlot}</View> : null}
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} accessibilityLabel={accessibilityLabel ?? title}>
        {inner(false)}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${title}${meta ? `, ${meta}` : ""}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      {({ pressed }) => inner(pressed)}
    </Pressable>
  );
}

export function Card({
  children,
  dashed = false,
  testID,
  style,
}: {
  children: ReactNode;
  dashed?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  return (
    <View testID={testID} style={[styles.card, dashed ? styles.dashed : undefined, style]}>
      {children}
    </View>
  );
}

export function StatCell({
  label,
  value,
  mono = false,
  inverted = false,
  testID,
  style,
}: {
  label: string;
  value: string;
  mono?: boolean;
  inverted?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  return (
    <View
      testID={testID}
      style={[styles.statCell, inverted ? styles.statCellInverted : undefined, style]}
    >
      <Text variant="labelUppercaseSm" tone={inverted ? "inverse" : "muted"} numberOfLines={1}>
        {label}
      </Text>
      <Text
        variant={mono ? "monoData" : "cardTitle"}
        tone={inverted ? "inverse" : "default"}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

export function GroupHeader({
  label,
  right,
  testID,
}: {
  label: string;
  right?: ReactNode;
  testID?: string;
}): ReactElement {
  return (
    <View testID={testID} style={styles.groupHeader}>
      <Text variant="monoData">{label.toUpperCase()}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderBottomWidth: 1,
    borderColor: color.border,
  },
  rowDefault: {
    backgroundColor: color.surface,
  },
  rowPressed: {
    backgroundColor: color.surfaceMuted,
  },
  rowSelected: {
    backgroundColor: color.onSurface,
  },
  dashed: {
    borderStyle: "dashed",
  },
  iconTile: {
    width: 48,
    height: 48,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTileSelected: {
    backgroundColor: color.onSurface,
    borderColor: color.surface,
  },
  body: {
    flex: 1,
    gap: space.xs,
  },
  trailing: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  card: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.sm,
  },
  statCell: {
    backgroundColor: color.surfaceAlt,
    padding: space.md,
    gap: space.xs,
  },
  statCellInverted: {
    backgroundColor: color.onSurface,
  },
  groupHeader: {
    minHeight: 30,
    backgroundColor: color.surfaceMuted,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
