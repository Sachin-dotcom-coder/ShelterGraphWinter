// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarCheckIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} d="M18.4697 6.46967C18.7626 6.17678 19.2373 6.17678 19.5302 6.46967C19.8231 6.76256 19.8231 7.23732 19.5302 7.53022L9.53022 17.5302C9.23732 17.8231 8.76256 17.8231 8.46967 17.5302L4.46967 13.5302C4.17678 13.2373 4.17678 12.7626 4.46967 12.4697C4.76256 12.1768 5.23732 12.1768 5.53022 12.4697L8.99994 15.9394L18.4697 6.46967Z" /></G>
      ) : (
        <G><Path fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13L9 17L19 7" /></G>
      )}
    </Svg>
  );
}
