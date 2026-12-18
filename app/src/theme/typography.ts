import type { TextStyle } from "react-native";
import { typeTokens } from "./tokens";
import type { TypographyToken } from "./tokens";

export type SupportedTypographyLang = "en" | "hi";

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
  "Noto Sans Devanagari": {
    400: "NotoSansDevanagari_400Regular",
    500: "NotoSansDevanagari_500Medium",
    700: "NotoSansDevanagari_700Bold",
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
  lang: SupportedTypographyLang = "en",
): string {
  if (!fontsLoaded) return FALLBACK_FONT_FAMILY;
  if (lang === "hi" && fontFamily !== "JetBrains Mono") {
    return FONT_FAMILY_MAP["Noto Sans Devanagari"]?.[fontWeight] ?? FALLBACK_FONT_FAMILY;
  }
  return FONT_FAMILY_MAP[fontFamily]?.[fontWeight] ?? FALLBACK_FONT_FAMILY;
}

export function getTypographyStyle(
  variant: TypographyToken,
  fontsLoaded = true,
  lang: SupportedTypographyLang = "en",
): TextStyle {
  const token = typeTokens[variant];
  const isHindiNonMono = lang === "hi" && token.fontFamily !== "JetBrains Mono";
  return {
    fontFamily: resolveFontFamily(token.fontFamily, token.fontWeight, fontsLoaded, lang),
    fontSize: token.fontSize,
    lineHeight: isHindiNonMono
      ? Math.max(token.lineHeight, Math.ceil(token.fontSize * 1.5))
      : token.lineHeight,
    letterSpacing: isHindiNonMono ? 0 : token.letterSpacing,
  };
}

export const type: Record<TypographyToken, TextStyle> = {
  displayXl: getTypographyStyle("displayXl"),
  headlineLg: getTypographyStyle("headlineLg"),
  headlineMd: getTypographyStyle("headlineMd"),
  bodyMd: getTypographyStyle("bodyMd"),
  cardTitle: getTypographyStyle("cardTitle"),
  button: getTypographyStyle("button"),
  label: getTypographyStyle("label"),
  caption: getTypographyStyle("caption"),
  monoData: getTypographyStyle("monoData"),
  tabLabel: getTypographyStyle("tabLabel"),
};
