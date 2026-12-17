export interface HitTargetSample {
  id: string;
  width: number;
  height: number;
  hitSlop?: number;
}

export interface HitTargetViolation {
  id: string;
  effectiveWidth: number;
  effectiveHeight: number;
}

export const MIN_HIT_TARGET_DP = 48;

export function auditHitTargets(samples: readonly HitTargetSample[]): HitTargetViolation[] {
  const violations: HitTargetViolation[] = [];
  for (const s of samples) {
    const slop = s.hitSlop ?? 0;
    const effectiveWidth = s.width + slop * 2;
    const effectiveHeight = s.height + slop * 2;
    if (effectiveWidth < MIN_HIT_TARGET_DP || effectiveHeight < MIN_HIT_TARGET_DP) {
      violations.push({ id: s.id, effectiveWidth, effectiveHeight });
    }
  }
  return violations;
}
