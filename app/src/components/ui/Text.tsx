import type { ReactElement, ReactNode } from "react";
import {
  Platform,
  Text as RNText,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
} from "react-native";
import { color, type TypographyToken } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";

export type TextTone = "default" | "muted" | "inverse";

export interface TextProps extends Omit<RNTextProps, "style"> {
  variant?: TypographyToken;
  tone?: TextTone;
  align?: "left" | "justify" | "center" | "right";
  style?: StyleProp<TextStyle>;
  children?: ReactNode;
}

const TONE_COLORS: Record<TextTone, string> = {
  default: color.onSurface,
  muted: color.onSurfaceVariant,
  inverse: color.surface,
};

const UPPERCASE_VARIANTS = new Set<TypographyToken>([
  "labelUppercase",
  "labelUppercaseSm",
  "tabLabel",
]);

function getMaxFontSizeMultiplier(variant: TypographyToken): number {
  if (variant === "displayXl") return 1.0;
  if (variant === "bodyMd") return 1.5;
  return 1.3;
}

export function Text({
  variant = "bodyMd",
  tone = "default",
  align,
  style,
  children,
  maxFontSizeMultiplier,
  ...rest
}: TextProps): ReactElement {
  const baseStyle = getTypographyStyle(variant);
  const resolvedAlign = align ?? (variant === "bodyMd" ? "justify" : undefined);

  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? getMaxFontSizeMultiplier(variant)}
      android_hyphenationFrequency={
        Platform.OS === "android" ? (variant === "bodyMd" ? "normal" : "none") : undefined
      }
      style={[
        baseStyle,
        { color: TONE_COLORS[tone] },
        UPPERCASE_VARIANTS.has(variant) ? { textTransform: "uppercase" } : undefined,
        resolvedAlign ? { textAlign: resolvedAlign } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}
