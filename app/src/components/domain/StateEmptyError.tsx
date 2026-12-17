import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { ButtonSecondary } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { color, space } from "@/theme/tokens";

function ConstructivistGraphic(): ReactElement {
  return (
    <Svg width={96} height={72} viewBox="0 0 96 72" accessible={false}>
      <Rect
        x={1}
        y={1}
        width={94}
        height={70}
        fill={color.surfaceAlt}
        stroke={color.border}
        strokeWidth={1}
      />
      <Rect x={12} y={14} width={40} height={44} fill={color.onSurface} />
      <Line x1={52} y1={14} x2={84} y2={58} stroke={color.border} strokeWidth={1.5} />
      <Line x1={12} y1={36} x2={84} y2={36} stroke={color.border} strokeWidth={1} />
      <Circle cx={74} cy={22} r={7} fill={color.primary} />
    </Svg>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  testID,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}): ReactElement {
  return (
    <View testID={testID} style={styles.container}>
      <ConstructivistGraphic />
      <Text variant="headlineMd" align="center">
        {title}
      </Text>
      <Text variant="bodyMd" tone="muted" align="left">
        {body}
      </Text>
      {actionLabel && onAction ? <ButtonSecondary label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorState({
  title = "UNABLE TO LOAD DATA",
  body,
  requestId,
  retryLabel = "RETRY",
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
  return (
    <View testID={testID} accessibilityRole="alert" style={styles.container}>
      <ConstructivistGraphic />
      <Text variant="headlineMd" align="center">
        {title}
      </Text>
      <Text variant="bodyMd" tone="muted" align="left">
        {body}
      </Text>
      {requestId ? (
        <Text variant="caption" tone="muted">
          REF: {requestId}
        </Text>
      ) : null}
      {onRetry ? <ButtonSecondary label={retryLabel} icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.lg,
    gap: space.md,
    alignItems: "flex-start",
  },
});
