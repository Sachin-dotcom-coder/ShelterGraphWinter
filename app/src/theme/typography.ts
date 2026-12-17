import type { TextStyle } from "react-native";
import { typeTokens } from "./tokens";
import type { TypographyToken } from "./tokens";

/**
 * Android requires a distinct fontFamily string per weight rather than fontWeight.
 * Map (family, weight) from design.md tokens to loaded @expo-google-fonts names.
 */
export const FONT_FAMILY_MAP: Record<string, Record<number, string>> = {
  "Instrument Sans": {
    400: "InstrumentSans_400Regular",
    500: "InstrumentSans_500Medium",
    700: "InstrumentSans_700Bold",
  },
  "JetBrains Mono": {
    500: "JetBrainsMono_500Medium",
  },
};

export const FALLBACK_FONT_FAMILY = "System";

export function resolveFontFamily(
  fontFamily: string,
  fontWeight: number,
  fontsLoaded = true,
): string {
  if (!fontsLoaded) return FALLBACK_FONT_FAMILY;
  return FONT_FAMILY_MAP[fontFamily]?.[fontWeight] ?? FALLBACK_FONT_FAMILY;
}

export function getTypographyStyle(variant: TypographyToken, fontsLoaded = true): TextStyle {
  const token = typeTokens[variant];
  return {
    fontFamily: resolveFontFamily(token.fontFamily, token.fontWeight, fontsLoaded),
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    letterSpacing: token.letterSpacing,
  };
}

export const type: Record<TypographyToken, TextStyle> = {
  displayXl: getTypographyStyle("displayXl"),
  headlineLg: getTypographyStyle("headlineLg"),
  headlineMd: getTypographyStyle("headlineMd"),
  bodyMd: getTypographyStyle("bodyMd"),
  cardTitle: getTypographyStyle("cardTitle"),
  labelUppercase: getTypographyStyle("labelUppercase"),
  labelUppercaseSm: getTypographyStyle("labelUppercaseSm"),
  caption: getTypographyStyle("caption"),
  monoData: getTypographyStyle("monoData"),
  tabLabel: getTypographyStyle("tabLabel"),
};
