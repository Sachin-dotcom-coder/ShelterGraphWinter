import { generatedTokens } from "./tokens.generated";
import type { ColorToken, RoundedToken, SpacingToken, TypographyToken } from "./tokens.generated";

export { generatedTokens };
export type { ColorToken, RoundedToken, SpacingToken, TypographyToken };

export const color = generatedTokens.colors;
export const space = generatedTokens.spacing;
export const radius = generatedTokens.rounded;
export const typeTokens = generatedTokens.typography;
export const componentRecipes = generatedTokens.components;

/**
 * Only translucent element permitted in the design system (modal backdrop scrim).
 * Not a surface/chrome color token.
 */
export const overlayScrim = "rgba(0, 0, 0, 0.4)" as const;
