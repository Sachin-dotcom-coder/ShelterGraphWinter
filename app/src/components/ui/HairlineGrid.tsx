import { Children, type ReactElement, type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
  useWindowDimensions,
} from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { Text } from "./Text";

export type CellBackground = "surface" | "surfaceAlt" | "muted" | "inverse";

const CELL_BG_MAP: Record<CellBackground, string> = {
  surface: color.surface,
  surfaceAlt: color.surfaceAlt,
  muted: color.surfaceMuted,
  inverse: color.onSurface,
};

export interface CellProps {
  background?: CellBackground;
  padding?: number;
  flex?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}

export function Cell({
  background = "surfaceAlt",
  padding = space.md,
  flex,
  style,
  children,
  testID,
}: CellProps): ReactElement {
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: CELL_BG_MAP[background],
          padding,
        },
        flex !== undefined ? { flex } : undefined,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface HairlineGridProps {
  columns?: number;
  bordered?: boolean;
  collapseAtSmallWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  testID?: string;
}

export function resolveGridColumns(requested: number, width: number, collapse = true): number {
  if (collapse && width > 0 && width <= 340 && requested >= 3) {
    return 2;
  }
  return Math.max(1, requested);
}

export function HairlineGrid({
  columns = 2,
  bordered = true,
  collapseAtSmallWidth = true,
  style,
  children,
  testID,
}: HairlineGridProps): ReactElement {
  const { width } = useWindowDimensions();
  const effectiveCols = resolveGridColumns(columns, width, collapseAtSmallWidth);
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += effectiveCols) {
    rows.push(items.slice(i, i + effectiveCols));
  }

  return (
    <View
      testID={testID}
      style={[styles.gridContainer, bordered ? styles.gridBordered : undefined, style]}
    >
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((child, colIndex) => (
            <View key={colIndex} style={styles.slot}>
              {child}
            </View>
          ))}
          {row.length < effectiveCols &&
            Array.from({ length: effectiveCols - row.length }).map((_, fillerIdx) => (
              <View key={`filler-${fillerIdx}`} style={[styles.slot, styles.filler]} />
            ))}
        </View>
      ))}
    </View>
  );
}

export function Divider({
  vertical = false,
  dashed = false,
  style,
}: {
  vertical?: boolean;
  dashed?: boolean;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  return (
    <View
      style={[
        vertical ? styles.dividerVertical : styles.dividerHorizontal,
        dashed ? styles.dividerDashed : undefined,
        style,
      ]}
    />
  );
}

export function Strip({
  label,
  mono = false,
  right,
  testID,
  style,
}: {
  label: string;
  mono?: boolean;
  right?: ReactNode;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  return (
    <View testID={testID} style={[styles.strip, style]}>
      <Text variant={mono ? "monoData" : "label"} numberOfLines={2} style={styles.stripLabel}>
        {label}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    backgroundColor: color.borderSubtle,
    borderRadius: radius.lg,
    overflow: "hidden",
    gap: 1,
  },
  gridBordered: {
    borderWidth: 1,
    borderColor: color.border,
  },
  row: {
    flexDirection: "row",
    gap: 1,
  },
  slot: {
    flex: 1,
    backgroundColor: color.surfaceAlt,
  },
  filler: {
    backgroundColor: color.surface,
  },
  dividerHorizontal: {
    height: 1,
    width: "100%",
    backgroundColor: color.borderSubtle,
  },
  dividerVertical: {
    width: 1,
    height: "100%",
    backgroundColor: color.borderSubtle,
  },
  dividerDashed: {
    backgroundColor: "transparent",
    borderTopWidth: 1,
    borderColor: color.border,
    borderStyle: "dashed",
  },
  strip: {
    minHeight: 34,
    backgroundColor: color.ice,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  stripLabel: {
    flex: 1,
  },
});
