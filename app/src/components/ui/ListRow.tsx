import type { ReactElement, ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { Icon } from "./Icon";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export interface ListRowProps {
  leadingIcon?: SolarIconName;
  title: string;
  subtitle?: string;
  meta?: string;
  trailingSlot?: ReactNode;
  selected?: boolean;
  dashed?: boolean;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

export function ListRow({
  leadingIcon,
  title,
  subtitle,
  meta,
  trailingSlot,
  selected = false,
  dashed = false,
  onPress,
  testID,
  accessibilityLabel,
}: ListRowProps): ReactElement {
  const rowContent = (
    <View
      testID={onPress ? undefined : testID}
      style={[
        styles.row,
        selected ? styles.rowSelected : styles.rowDefault,
        dashed ? styles.dashed : undefined,
      ]}
    >
      {leadingIcon ? (
        <View style={[styles.iconTile, selected ? styles.iconTileSelected : undefined]}>
          <Icon
            name={leadingIcon}
            variant={selected ? "bold" : "linear"}
            size={20}
            colorToken={selected ? "onNavy" : "navy"}
          />
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="cardTitle" tone={selected ? "inverse" : "default"} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodyMd" tone={selected ? "inverse" : "muted"} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text variant="monoData" tone={selected ? "inverse" : "muted"} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailingSlot ? <View style={styles.trailing}>{trailingSlot}</View> : null}
    </View>
  );

  if (!onPress) return rowContent;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${title}${meta ? `, ${meta}` : ""}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pressWrap,
        pressed && !selected ? styles.rowPressed : undefined,
      ]}
    >
      {rowContent}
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
      <Text variant="caption" tone={inverted ? "inverse" : "muted"} numberOfLines={1}>
        {label}
      </Text>
      <Text variant={mono ? "monoData" : "cardTitle"} tone={inverted ? "inverse" : "default"}>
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
      <Text variant="label" tone="navy">
        {label}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  pressWrap: {
    borderRadius: radius.lg,
  },
  row: {
    minHeight: 56,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    marginBottom: space.xs,
  },
  rowDefault: {
    backgroundColor: color.surfaceAlt,
  },
  rowPressed: {
    opacity: 0.9,
  },
  rowSelected: {
    backgroundColor: color.navy,
    borderColor: color.navy,
  },
  dashed: {
    borderStyle: "dashed",
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: color.ice,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTileSelected: {
    backgroundColor: color.navySoft,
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
    borderRadius: radius.lg,
    padding: space.cardPadding,
    gap: space.sm,
  },
  statCell: {
    backgroundColor: color.surfaceAlt,
    padding: space.md,
    gap: space.xs,
  },
  statCellInverted: {
    backgroundColor: color.navy,
  },
  groupHeader: {
    minHeight: 34,
    backgroundColor: color.ice,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
