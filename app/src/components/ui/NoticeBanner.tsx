import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space, type ColorToken } from "@/theme/tokens";
import { ButtonText } from "./Button";
import { Icon } from "./Icon";
import { Text, type TextTone } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export type NoticeVariant = "info" | "stale" | "offline" | "error" | "disclaimer";

const VARIANT_ICON: Record<NoticeVariant, SolarIconName> = {
  info: "info-circle",
  stale: "refresh",
  offline: "wi-fi-router-minimalistic",
  error: "danger-circle",
  disclaimer: "shield-warning",
};

const VARIANT_STYLE: Record<
  NoticeVariant,
  { bg: string; border: string; iconColor: ColorToken; textTone: TextTone }
> = {
  info: {
    bg: color.ice,
    border: color.borderSubtle,
    iconColor: "navy",
    textTone: "default",
  },
  disclaimer: {
    bg: color.ice,
    border: color.borderSubtle,
    iconColor: "navy",
    textTone: "navy",
  },
  stale: {
    bg: color.amberSoft,
    border: color.amber,
    iconColor: "onSurface",
    textTone: "default",
  },
  offline: {
    bg: color.surfaceMuted,
    border: color.border,
    iconColor: "onSurfaceVariant",
    textTone: "default",
  },
  error: {
    bg: color.dangerSoft,
    border: color.danger,
    iconColor: "danger",
    textTone: "danger",
  },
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
  const { t } = useTranslation();
  const palette = VARIANT_STYLE[variant];

  return (
    <View
      testID={testID}
      accessibilityRole={variant === "error" ? "alert" : "summary"}
      accessibilityLiveRegion={variant === "error" ? "assertive" : "polite"}
      style={[
        styles.container,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <View style={styles.leftRow}>
        <Icon
          name={VARIANT_ICON[variant]}
          variant="linear"
          size={16}
          colorToken={palette.iconColor}
        />
        <View style={styles.textWrap}>
          <Text variant="caption" tone={palette.textTone} style={styles.messageText}>
            {message}
          </Text>
          {refId ? (
            <Text variant="monoData" tone="muted">
              {t("label.refId", { id: refId })}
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
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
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
