import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, space } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";
import { Text } from "./Text";

export interface HeroNumeralProps {
  value: string | number;
  kicker: string;
  caption?: string;
  accessibilityLabel: string;
  showHairlines?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function computeHeroFontSize(displayText: string): number {
  const digitsOrChars = displayText.replace(/[^0-9A-Za-z]/g, "").length;
  if (digitsOrChars <= 3) return 88;
  if (digitsOrChars === 4) return 76;
  return 64;
}

export function HeroNumeral({
  value,
  kicker,
  caption,
  accessibilityLabel,
  testID,
  style,
}: HeroNumeralProps): ReactElement {
  const text = String(value);
  const baseStyle = getTypographyStyle("displayXl");
  const fontSize = computeHeroFontSize(text);
  const lineHeight = Math.round(fontSize * 1.0);
  const letterSpacing = Number((fontSize * -0.03).toFixed(2));

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, style]}
    >
      <Text variant="label" tone="muted">
        {kicker}
      </Text>
      <Text
        variant="displayXl"
        tone="navy"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[baseStyle, { fontSize, lineHeight, letterSpacing }]}
      >
        {text}
      </Text>
      {caption ? (
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.xs,
  },
});
