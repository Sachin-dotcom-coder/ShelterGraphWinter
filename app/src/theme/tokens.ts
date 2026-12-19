import type { BoxShadowValue } from "react-native";
import { environment } from "@/config/environment";
import { generatedTokens } from "./tokens.generated";
import type {
  ColorToken,
  RoundedToken,
  ShadowToken,
  SpacingToken,
  TypographyToken,
} from "./tokens.generated";

export { generatedTokens };
export type { ColorToken, RoundedToken, ShadowToken, SpacingToken, TypographyToken };
export { getDensityForRole, useDensity, type DensityMode, type DensityTokens } from "./density";

export const color = generatedTokens.colors;
export const space = {
  ...generatedTokens.spacing,
  xxl: 48,
} as const;
export const radius = {
  none: 0,
  ...generatedTokens.rounded,
} as const;
export const typeTokens = generatedTokens.typography;
export const shadowTokens = generatedTokens.shadows;
export const gradient = generatedTokens.gradients;
export const motion = generatedTokens.motion;
export const componentRecipes = generatedTokens.components;
export const overlayScrim = generatedTokens.colors.scrim;

/**
 * Returns RN `boxShadow` object array for the token, or a low-fx Android elevation fallback
 * when `EXPO_PUBLIC_LOW_FX=true` (design.md §5).
 */
export function getElevationStyle(token: ShadowToken): {
  boxShadow?: readonly BoxShadowValue[];
  elevation?: number;
} {
  if (environment.lowFx) {
    return { elevation: 2 };
  }
  return {
    boxShadow: shadowTokens[token] as unknown as readonly BoxShadowValue[],
  };
}
