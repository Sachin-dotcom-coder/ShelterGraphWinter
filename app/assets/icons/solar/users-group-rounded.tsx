// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { Circle, Ellipse, G, Path, Svg } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function SolarUsersGroupRoundedIcon({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {variant === "bold" ? (
        <G><Path fill={color} d="M9 13.001C12.866 13.001 16 14.7918 16 17.001C16 19.2101 12.866 21.001 9 21.001C5.13401 21.001 2 19.2101 2 17.001C2 14.7918 5.13401 13.001 9 13.001Z" /><Path fill={color} d="M16.4756 14.001C18.9605 14.0011 20.9987 15.3434 20.999 17C20.999 18.6569 18.9628 20 16.4775 20C17.2097 19.1997 17.7138 18.1955 17.7139 17.002C17.7139 15.8071 17.209 14.8017 16.4756 14.001Z" /><Path fill={color} d="M9 2C11.2091 2 13 3.79086 13 6C13 8.20914 11.2091 10 9 10C6.79086 10 5 8.20914 5 6C5 3.79086 6.79086 2 9 2Z" /><Path fill={color} d="M14.999 3.00098C16.6557 3.00118 17.999 4.34425 17.999 6.00098C17.9989 7.6576 16.6556 9.00078 14.999 9.00098C14.6378 9.00098 14.2914 8.93633 13.9707 8.81934C14.4435 7.98748 14.7138 7.02523 14.7139 6C14.7139 4.97534 14.444 4.0132 13.9717 3.18164C14.2921 3.06489 14.6382 3.00098 14.999 3.00098Z" /></G>
      ) : (
        <G><G fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.5}><Circle cx={9} cy={6} r={4} /><Path d="M15 9C16.6569 9 18 7.65685 18 6C18 4.34315 16.6569 3 15 3" /><Ellipse cx={9} cy={17} rx={7} ry={4} /><Path d="M18 14C19.7542 14.3847 21 15.3589 21 16.5C21 17.5293 19.9863 18.4229 18.5 18.8704" /></G></G>
      )}
    </Svg>
  );
}
