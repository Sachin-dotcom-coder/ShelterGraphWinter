import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space, type ColorToken } from "@/theme/tokens";
import { Icon } from "./Icon";
import { Text, type TextTone } from "./Text";
import {
  STATUS_META,
  URGENCY_META,
  normalizeStatusKey,
  numericUrgencyToLevel,
  type PillSemanticTone,
  type UrgencyLevel,
} from "./statusMeta";
import type { SolarIconName } from "../../../assets/icons/solar";

export interface BadgeProps {
  label: string;
  icon?: SolarIconName;
  iconVariant?: "linear" | "bold";
  pillTone?: PillSemanticTone;
  inverted?: boolean;
  muted?: boolean;
  dashed?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

const PILL_BG: Record<PillSemanticTone, string> = {
  amber: color.amberSoft,
  ice: color.iceStrong,
  success: color.successSoft,
  muted: color.surfaceMuted,
  danger: color.dangerSoft,
  navy: color.navy,
  default: color.ice,
};

const PILL_FG: Record<PillSemanticTone, { text: TextTone; icon: ColorToken }> = {
  amber: { text: "default", icon: "onSurface" },
  ice: { text: "navy", icon: "navy" },
  success: { text: "default", icon: "success" },
  muted: { text: "muted", icon: "onSurfaceVariant" },
  danger: { text: "default", icon: "danger" },
  navy: { text: "inverse", icon: "onNavy" },
  default: { text: "default", icon: "onSurface" },
};

export function Badge({
  label,
  icon,
  iconVariant = "linear",
  pillTone = "default",
  inverted = false,
  muted = false,
  dashed = false,
  accessibilityLabel,
  testID,
  style,
}: BadgeProps): ReactElement {
  const effectiveTone: PillSemanticTone = inverted
    ? "navy"
    : muted && pillTone === "default"
      ? "muted"
      : pillTone;
  const fg = PILL_FG[effectiveTone];

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.badge,
        { backgroundColor: PILL_BG[effectiveTone] },
        dashed ? styles.dashed : undefined,
        style,
      ]}
    >
      {icon ? <Icon name={icon} variant={iconVariant} size={16} colorToken={fg.icon} /> : null}
      <Text variant="label" tone={fg.text} numberOfLines={1}>
        {label}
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
  const { t } = useTranslation();
  const level = typeof urgency === "number" ? numericUrgencyToLevel(urgency) : urgency;
  const meta = URGENCY_META[level];
  const translatedLabel = t(meta.labelKey, { defaultValue: meta.label });
  return (
    <Badge
      testID={testID}
      label={translatedLabel}
      icon={meta.icon}
      iconVariant={meta.variant}
      pillTone={meta.pillTone}
      inverted={meta.inverted}
      accessibilityLabel={translatedLabel}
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
  const { t } = useTranslation();
  const key = normalizeStatusKey(status);
  const meta = STATUS_META[key];
  const inverted = activeOverride ?? Boolean(meta.inverted);
  const translatedLabel = t(meta.labelKey, { defaultValue: meta.label });
  return (
    <Badge
      testID={testID}
      label={translatedLabel}
      icon={meta.icon}
      iconVariant={inverted ? "bold" : "linear"}
      pillTone={inverted ? "navy" : meta.pillTone}
      inverted={inverted}
      muted={!inverted && Boolean(meta.muted)}
      dashed={dashed}
      accessibilityLabel={translatedLabel}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    minHeight: 28,
  },
  dashed: {
    borderStyle: "dashed",
    borderColor: color.border,
  },
});
