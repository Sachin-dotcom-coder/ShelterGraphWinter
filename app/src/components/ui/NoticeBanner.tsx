import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, space } from "@/theme/tokens";
import { ButtonText } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export type NoticeVariant = "info" | "stale" | "offline" | "error" | "disclaimer";

const VARIANT_ICON: Record<NoticeVariant, SolarIconName> = {
  info: "info-circle",
  stale: "refresh",
  offline: "wi-fi-router-minimalistic",
  error: "danger-triangle",
  disclaimer: "shield-warning",
};

export interface NoticeBannerProps {
  variant?: NoticeVariant;
  message: string;
  refId?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function NoticeBanner({
  variant = "info",
  message,
  refId,
  actionLabel,
  onAction,
  actionDisabled = false,
  testID,
  style,
}: NoticeBannerProps): ReactElement {
  return (
    <View
      testID={testID}
      accessibilityRole={variant === "error" ? "alert" : "summary"}
      accessibilityLiveRegion={variant === "error" ? "assertive" : "polite"}
      style={[styles.container, style]}
    >
      <View style={styles.leftRow}>
        <Icon name={VARIANT_ICON[variant]} variant="linear" size={16} tone="default" />
        <View style={styles.textWrap}>
          <Text variant="labelUppercase" style={styles.messageText}>
            {message}
          </Text>
          {refId ? (
            <Text variant="caption" tone="muted">
              REF: {refId}
            </Text>
          ) : null}
        </View>
      </View>
      {actionLabel && onAction ? (
        <ButtonText
          label={actionLabel}
          onPress={onAction}
          disabled={actionDisabled}
          testID={testID ? `${testID}-action` : undefined}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 32,
    backgroundColor: color.surfaceMuted,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  leftRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.xs,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  messageText: {
    flexShrink: 1,
  },
});
