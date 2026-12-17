import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { Icon } from "./Icon";
import { Text } from "./Text";
import {
  STATUS_META,
  URGENCY_META,
  normalizeStatusKey,
  numericUrgencyToLevel,
  type UrgencyLevel,
} from "./statusMeta";
import type { SolarIconName } from "../../../assets/icons/solar";

export interface BadgeProps {
  label: string;
  icon?: SolarIconName;
  iconVariant?: "linear" | "bold";
  inverted?: boolean;
  muted?: boolean;
  dashed?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Badge({
  label,
  icon,
  iconVariant = "linear",
  inverted = false,
  muted = false,
  dashed = false,
  accessibilityLabel,
  testID,
  style,
}: BadgeProps): ReactElement {
  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.badge,
        inverted ? styles.inverted : muted ? styles.muted : styles.default,
        dashed ? styles.dashed : undefined,
        style,
      ]}
    >
      {icon ? (
        <Icon
          name={icon}
          variant={iconVariant}
          size={16}
          colorToken={inverted ? "surface" : "onSurface"}
        />
      ) : null}
      <Text variant="monoData" tone={inverted ? "inverse" : "default"} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function UrgencyBadge({
  urgency,
  testID,
}: {
  urgency: UrgencyLevel | number;
  testID?: string;
}): ReactElement {
  const level = typeof urgency === "number" ? numericUrgencyToLevel(urgency) : urgency;
  const meta = URGENCY_META[level];
  return (
    <Badge
      testID={testID}
      label={meta.label}
      icon={meta.icon}
      iconVariant={meta.variant}
      inverted={meta.inverted}
      accessibilityLabel={meta.a11yText}
    />
  );
}

export function StatusBadge({
  status,
  activeOverride,
  dashed = false,
  testID,
}: {
  status: string;
  activeOverride?: boolean;
  dashed?: boolean;
  testID?: string;
}): ReactElement {
  const key = normalizeStatusKey(status);
  const meta = STATUS_META[key];
  const inverted = activeOverride ?? Boolean(meta.inverted);
  return (
    <Badge
      testID={testID}
      label={meta.label}
      icon={meta.icon}
      iconVariant={inverted ? "bold" : "linear"}
      inverted={inverted}
      muted={!inverted && Boolean(meta.muted)}
      dashed={dashed}
      accessibilityLabel={meta.a11yText}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.none,
  },
  default: {
    backgroundColor: color.surfaceAlt,
  },
  inverted: {
    backgroundColor: color.onSurface,
  },
  muted: {
    backgroundColor: color.surfaceMuted,
  },
  dashed: {
    borderStyle: "dashed",
  },
});
