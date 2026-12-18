import { generatedTokens } from "./tokens.generated";
import type { ColorToken, RoundedToken, SpacingToken, TypographyToken } from "./tokens.generated";

export { generatedTokens };
export type { ColorToken, RoundedToken, SpacingToken, TypographyToken };
export { getDensityForRole, useDensity, type DensityMode, type DensityTokens } from "./density";

export const color = generatedTokens.colors;
export const space = generatedTokens.spacing;
export const radius = generatedTokens.rounded;
export const typeTokens = generatedTokens.typography;
export const componentRecipes = generatedTokens.components;

/**
 * Only translucent element permitted in the design system (modal backdrop scrim).
 * Cool navy 40% tint matching Theme v2 BottomSheet spec.
 */
export const overlayScrim = "rgba(11, 42, 74, 0.4)" as const;
