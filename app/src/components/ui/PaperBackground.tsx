import type { ReactElement, ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { environment } from "@/config/environment";
import { color, radius } from "@/theme/tokens";

const TOP_LEFT_GLOW_COLORS = [color.tintPrimary, "transparent"] as const;
const BOTTOM_RIGHT_GLOW_COLORS = ["transparent", color.tintAtmospheric] as const;

/**
 * Warm cream paper canvas with faint terracotta (top-left) and lavender (bottom-right)
 * atmospheric glows (design.md §2.1). Falls back to flat paper when EXPO_PUBLIC_LOW_FX=true.
 */
export function PaperBackground({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}): ReactElement {
  return (
    <View testID={testID} style={[styles.root, style]}>
      {!environment.lowFx ? (
        <>
          <LinearGradient
            pointerEvents="none"
            colors={TOP_LEFT_GLOW_COLORS}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.85, y: 0.85 }}
            style={styles.topLeftGlow}
          />
          <LinearGradient
            pointerEvents="none"
            colors={BOTTOM_RIGHT_GLOW_COLORS}
            start={{ x: 0.15, y: 0.15 }}
            end={{ x: 1, y: 1 }}
            style={styles.bottomRightGlow}
          />
        </>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
    position: "relative",
  },
  topLeftGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "75%",
    height: "40%",
    borderBottomRightRadius: radius.xl,
    opacity: 0.5,
  },
  bottomRightGlow: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: "80%",
    height: "42%",
    borderTopLeftRadius: radius.xl,
    opacity: 0.45,
  },
});
