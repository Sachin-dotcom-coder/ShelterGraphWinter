import type { ReactElement, ReactNode } from "react";
import {
  Platform,
  Text as RNText,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
} from "react-native";
import { useLanguageStore } from "@/state/languageStore";
import { color, type TypographyToken } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";

export type TextTone = "default" | "muted" | "inverse" | "navy" | "danger" | "success";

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
  inverse: color.onNavy,
  navy: color.navy,
  danger: color.danger,
  success: color.success,
};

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
  const lang = useLanguageStore((s) => s.lang);
  const baseStyle = getTypographyStyle(variant, true, lang);

  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? getMaxFontSizeMultiplier(variant)}
      android_hyphenationFrequency={
        Platform.OS === "android" ? (variant === "bodyMd" ? "normal" : "none") : undefined
      }
      style={[
        baseStyle,
        { color: TONE_COLORS[tone] },
        align ? { textAlign: align } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}
