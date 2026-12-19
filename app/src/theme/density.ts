import type { Role } from "@/auth/roleRouting";
import { useDevScenarioStore } from "@/state/stores";
import { generatedTokens } from "./tokens.generated";

export type DensityMode = "comfortable" | "compact";

export interface DensityTokens {
  mode: DensityMode;
  cardPadding: number;
  rowPaddingY: number;
  rowGap: number;
  sectionGap: number;
}

const spacing = generatedTokens.spacing;

export function getDensityForRole(role: Role): DensityTokens {
  if (role === "COORDINATOR") {
    return {
      mode: "compact",
      cardPadding: spacing.cardPaddingCompact,
      rowPaddingY: spacing.md,
      rowGap: spacing.sm,
      sectionGap: spacing.lg,
    };
  }
  return {
    mode: "comfortable",
    cardPadding: spacing.cardPadding,
    rowPaddingY: spacing.lg,
    rowGap: spacing.md,
    sectionGap: spacing.sectionGap,
  };
}

export function useDensity(roleOverride?: Role): DensityTokens {
  const activeRole = useDevScenarioStore((s) => s.activeRole);
  return getDensityForRole(roleOverride ?? activeRole);
}
