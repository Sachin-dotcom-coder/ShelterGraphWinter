// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { Circle, G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarMapPointIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} fillRule="evenodd" d="M12 2C16.4183 2 20 6.00258 20 10.5C20 14.9622 17.4466 19.8128 13.4629 21.6748C12.5343 22.1088 11.4657 22.1088 10.5371 21.6748C6.55337 19.8128 4 14.9622 4 10.5C4 6.00258 7.58172 2 12 2ZM12 7C10.3431 7 9 8.34315 9 10C9 11.6569 10.3431 13 12 13C13.6569 13 15 11.6569 15 10C15 8.34315 13.6569 7 12 7Z" clipRule="evenodd" /></G>
      ) : (
        <G><G fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.5}><Path d="M13.4629 21.6744C12.5343 22.1085 11.4657 22.1085 10.5371 21.6744C6.55332 19.8124 4 14.6055 4 10.1433C4 5.64588 7.58172 2 12 2C16.4183 2 20 5.64588 20 10.1433C20 14.6055 17.4467 19.8124 13.4629 21.6744Z" /><Circle cx={12} cy={10} r={3} /></G></G>
      )}
    </Svg>
  );
}
