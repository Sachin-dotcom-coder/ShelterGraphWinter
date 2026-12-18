import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ButtonSecondary } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { color, radius, space } from "@/theme/tokens";
import type { SolarIconName } from "../../../assets/icons/solar";

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  icon = "home-2",
  testID,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: SolarIconName;
  testID?: string;
}): ReactElement {
  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.iconCircle}>
        <Icon name={icon} variant="bold" size={32} tone="navy" />
      </View>
      <Text variant="headlineMd" align="center">
        {title}
      </Text>
      <Text variant="bodyMd" tone="muted" align="center">
        {body}
      </Text>
      {actionLabel && onAction ? <ButtonSecondary label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorState({
  title,
  body,
  requestId,
  retryLabel,
  onRetry,
  testID,
}: {
  title?: string;
  body: string;
  requestId?: string;
  retryLabel?: string;
  onRetry?: () => void;
  testID?: string;
}): ReactElement {
  const { t } = useTranslation();
  const displayTitle = title ?? t("title.unableToLoad");
  const displayRetry = retryLabel ?? t("btn.retry");

  return (
    <View testID={testID} accessibilityRole="alert" style={styles.container}>
      <View style={styles.errorCircle}>
        <Icon name="danger-circle" variant="bold" size={32} tone="danger" />
      </View>
      <Text variant="headlineMd" align="center">
        {displayTitle}
      </Text>
      <Text variant="bodyMd" tone="muted" align="center">
        {body}
      </Text>
      {requestId ? (
        <Text variant="caption" tone="muted">
          {`REF: ${requestId}`}
        </Text>
      ) : null}
      {onRetry ? <ButtonSecondary label={displayRetry} icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
    alignItems: "center",
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: color.ice,
    alignItems: "center",
    justifyContent: "center",
  },
  errorCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: color.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
