import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";
import { Text } from "./Text";
import { WatercolorRibbon, type WatercolorRibbonVariant } from "./WatercolorWash";

export interface HeroNumeralProps {
  value: string | number;
  kicker: string;
  caption?: string;
  accessibilityLabel: string;
  showHairlines?: boolean;
  ribbonVariant?: WatercolorRibbonVariant;
  showRibbon?: boolean;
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
  ribbonVariant = "sunrise",
  showRibbon = true,
  testID,
  style,
}: HeroNumeralProps): ReactElement {
  const text = String(value);
  const baseStyle = getTypographyStyle("displayXl", true);
  const fontSize = computeHeroFontSize(text);
  const lineHeight = Math.round(fontSize * 1.02);
  const letterSpacing = Number((fontSize * -0.025).toFixed(2));

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, style]}
    >
      {showRibbon ? (
        <View style={styles.ribbonWrap} pointerEvents="none">
          <WatercolorRibbon variant={ribbonVariant} height={112} opacity={0.35} />
        </View>
      ) : null}
      <Text variant="labelEyebrow" tone="muted">
        {kicker}
      </Text>
      <Text
        variant="displayXl"
        tone="default"
        italic
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[baseStyle, { fontSize, lineHeight, letterSpacing }]}
      >
        {text}
      </Text>
      {caption ? (
        <Text variant="captionItalic" tone="muted" numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.xs,
  },
  ribbonWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
});
