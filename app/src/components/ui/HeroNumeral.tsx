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
  if (digitsOrChars <= 3) return 144;
  if (digitsOrChars === 4) return 112;
  if (digitsOrChars === 5) return 88;
  return 68;
}

export function HeroNumeral({
  value,
  kicker,
  caption,
  accessibilityLabel,
  showHairlines = true,
  testID,
  style,
}: HeroNumeralProps): ReactElement {
  const text = String(value);
  const baseStyle = getTypographyStyle("displayXl");
  const fontSize = computeHeroFontSize(text);
  const lineHeight = Math.round(fontSize * 0.85);
  const letterSpacing = Number((fontSize * -0.04).toFixed(2));

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, style]}
    >
      {showHairlines ? (
        <View pointerEvents="none" style={styles.hairlinesLayer}>
          <View style={styles.verticalHairline} />
          <View style={styles.horizontalHairline} />
        </View>
      ) : null}
      <Text variant="labelUppercase" tone="muted">
        {kicker}
      </Text>
      <Text
        variant="displayXl"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.55}
        style={[baseStyle, { fontSize, lineHeight, letterSpacing }]}
      >
        {text}
      </Text>
      {caption ? (
        <Text variant="caption" tone="muted">
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    gap: space.xs,
    position: "relative",
    overflow: "hidden",
  },
  hairlinesLayer: {
    ...StyleSheet.absoluteFill,
    opacity: 0.3,
  },
  verticalHairline: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "50%",
    width: 1,
    backgroundColor: color.onSurfaceMuted,
  },
  horizontalHairline: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "50%",
    height: 1,
    backgroundColor: color.onSurfaceMuted,
  },
});
