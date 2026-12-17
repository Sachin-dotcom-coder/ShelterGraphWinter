// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarEyeIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} fillRule="evenodd" d="M12 4C16.1819 4 19.0285 6.49933 20.7256 8.7041C21.5755 9.80824 22 10.3607 22 12C22 13.6393 21.5755 14.1918 20.7256 15.2959C19.0285 17.5007 16.1819 20 12 20C7.81811 20 4.97149 17.5007 3.27441 15.2959C2.42453 14.1918 2 13.6393 2 12C2 10.3607 2.42453 9.80824 3.27441 8.7041C4.97149 6.49933 7.81811 4 12 4ZM12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9Z" clipRule="evenodd" /></G>
      ) : (
        <G><G fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.5}><Path d="M12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4Z" /><Path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" /></G></G>
      )}
    </Svg>
  );
}
