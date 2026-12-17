// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarAddIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} d="M12.0205 3.25C12.4347 3.25005 12.7705 3.58582 12.7705 4V11.25H20C20.4142 11.25 20.75 11.5858 20.75 12C20.75 12.4142 20.4142 12.75 20 12.75H12.7705V20C12.7705 20.4142 12.4347 20.75 12.0205 20.75C11.6063 20.75 11.2705 20.4142 11.2705 20V12.75H4C3.58579 12.75 3.25 12.4142 3.25 12C3.25 11.5858 3.58579 11.25 4 11.25H11.2705V4C11.2705 3.58579 11.6063 3.25 12.0205 3.25Z" /></G>
      ) : (
        <G><G fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.5}><Path d="M4 12L20 12" /><Path d="M12.0204 4L12.0205 20.0003" /></G></G>
      )}
    </Svg>
  );
}
