// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarAltArrowUpIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} d="M12.3704 8.16485L18.8001 14.7953C19.2013 15.2091 18.9581 16 18.4297 16H5.5703C5.04189 16 4.79869 15.2091 5.1999 14.7953L11.6296 8.16485C11.8427 7.94505 12.1573 7.94505 12.3704 8.16485Z" /></G>
      ) : (
        <G><Path fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 15L12 9L5 15" /></G>
      )}
    </Svg>
  );
}
