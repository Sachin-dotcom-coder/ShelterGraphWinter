import type { ReactElement } from "react";
import { Defs, Line, Pattern, Rect, Svg } from "react-native-svg";
import i18n from "@/i18n";
import {
  SOLAR_ICON_NAMES,
  SOLAR_ICON_REGISTRY,
  type SolarIconName,
} from "../../../assets/icons/solar";
import { color, type ColorToken } from "@/theme/tokens";

export type IconSize = 16 | 20 | 24 | 28 | 32;
export type IconVariant = "linear" | "bold";
export type IconTone = "default" | "muted" | "inverse" | "primary" | "navy" | "danger" | "success";

export interface IconProps {
  name: SolarIconName | (string & {});
  variant?: IconVariant;
  size?: IconSize;
  tone?: IconTone;
  colorToken?: ColorToken;
  accessibilityLabel?: string;
}

const TONE_COLOR_MAP: Record<IconTone, string> = {
  default: color.onSurface,
  muted: color.onSurfaceVariant,
  inverse: color.onNavy,
  primary: color.primary,
  navy: color.navy,
  danger: color.danger,
  success: color.success,
};

export function isKnownIconName(name: string): name is SolarIconName {
  return (SOLAR_ICON_NAMES as readonly string[]).includes(name);
}

export function resolveIconColor(tone: IconTone = "default", colorToken?: ColorToken): string {
  if (colorToken) return color[colorToken];
  return TONE_COLOR_MAP[tone];
}

function MissingIconFallback({ size, stroke }: { size: number; stroke: string }): ReactElement {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={i18n.t("label.iconMissing")}
    >
      <Defs>
        <Pattern
          id="missing-hatch"
          width={6}
          height={6}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <Line x1={0} y1={0} x2={0} y2={6} stroke={stroke} strokeWidth={1} />
        </Pattern>
      </Defs>
      <Rect
        x={1}
        y={1}
        width={22}
        height={22}
        stroke={stroke}
        strokeWidth={1}
        fill="url(#missing-hatch)"
      />
    </Svg>
  );
}

export function Icon({
  name,
  variant = "linear",
  size = 24,
  tone = "default",
  colorToken,
}: IconProps): ReactElement | null {
  const resolvedColor = resolveIconColor(tone, colorToken);
  if (!isKnownIconName(name)) {
    const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
    return isDev ? <MissingIconFallback size={size} stroke={resolvedColor} /> : null;
  }
  const Component = SOLAR_ICON_REGISTRY[name];
  return <Component size={size} color={resolvedColor} variant={variant} />;
}
