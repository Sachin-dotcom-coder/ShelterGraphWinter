import type { ReactElement, ReactNode } from "react";
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { color, radius } from "@/theme/tokens";
import ribbonDusk from "../../../assets/watercolor/ribbon-dusk.webp";
import ribbonSunrise from "../../../assets/watercolor/ribbon-sunrise.webp";

export type WashVariant = "terracotta" | "sage" | "lavender" | "storm" | "clay" | "paper-blend";

export type RibbonVariant = "sunrise" | "dusk";
export type WatercolorRibbonVariant = RibbonVariant;

const RIBBON_SOURCES: Record<RibbonVariant, ImageSourcePropType> = {
  sunrise: ribbonSunrise,
  dusk: ribbonDusk,
};

const DETERMINISTIC_VARIANTS: readonly WashVariant[] = [
  "terracotta",
  "sage",
  "lavender",
  "storm",
  "clay",
  "paper-blend",
];

/**
 * Picks a deterministic swatch variant from an entity ID.
 */
export function pickWashVariant(seedId: string): WashVariant {
  let hash = 0;
  for (let i = 0; i < seedId.length; i++) {
    hash = (hash * 31 + seedId.charCodeAt(i)) >>> 0;
  }
  const idx = hash % DETERMINISTIC_VARIANTS.length;
  return DETERMINISTIC_VARIANTS[idx] ?? "paper-blend";
}

export function WatercolorWash({
  size = 52,
  style,
  children,
}: {
  variant?: WashVariant;
  seedId?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}): ReactElement {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.circleWrap, { width: size, height: size, borderRadius: radius.full }, style]}
    >
      {children ? (
        <View style={styles.overlayCenter} pointerEvents="none">
          {children}
        </View>
      ) : null}
    </View>
  );
}

export function WatercolorRibbon({
  variant = "sunrise",
  height = 120,
  opacity = 0.9,
  style,
}: {
  variant?: RibbonVariant;
  height?: number;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.ribbonWrap, { height, opacity }, style]}
    >
      <Image
        source={RIBBON_SOURCES[variant]}
        accessibilityLabel=""
        resizeMode="cover"
        style={styles.ribbonImg}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circleWrap: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: color.primaryStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  overlayCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  ribbonWrap: {
    width: "100%",
    overflow: "hidden",
  },
  ribbonImg: {
    width: "100%",
    height: "100%",
  },
});
