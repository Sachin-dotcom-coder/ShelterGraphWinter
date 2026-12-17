import type { ReactElement, ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, space } from "@/theme/tokens";
import { TEST_IDS } from "@/testing/ids";
import { Badge } from "./Badges";
import { IconButton } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export type RoleLabel = "COMMUNITY" | "COORDINATOR" | "RESPONDER";

export interface TopAppBarProps {
  title: string;
  role?: RoleLabel;
  onBack?: () => void;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
}

export function TopAppBar({
  title,
  role,
  onBack,
  leftAction,
  rightAction,
}: TopAppBarProps): ReactElement {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.appBarOuter, { paddingTop: insets.top }]} testID={TEST_IDS.topAppBar}>
      <View style={styles.appBarGrid}>
        <View style={styles.appBarLeft}>
          {leftAction ??
            (onBack ? (
              <IconButton
                icon="alt-arrow-left"
                onPress={onBack}
                bordered={false}
                testID={TEST_IDS.topAppBarBack}
                accessibilityLabel="Go back"
              />
            ) : (
              <View style={styles.brandMark}>
                <Icon name="home-2" variant="bold" size={16} />
              </View>
            ))}
        </View>
        <View style={styles.appBarTitleCell}>
          <Text variant="labelUppercase" numberOfLines={1}>
            {title}
          </Text>
        </View>
        <View style={styles.appBarRight}>
          {rightAction ?? (role ? <Badge label={role} testID={TEST_IDS.roleChip} /> : null)}
        </View>
      </View>
    </View>
  );
}

export interface TabBarItem {
  key: string;
  label: string;
  icon: SolarIconName;
  accessibilityLabel?: string;
}

export interface TabBarProps {
  items: readonly TabBarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function TabBar({ items, activeKey, onSelect }: TabBarProps): ReactElement {
  const insets = useSafeAreaInsets();
  const bottomFillerHeight = Math.max(insets.bottom, 20);

  return (
    <View style={styles.tabBarWrapper} testID={TEST_IDS.tabBar}>
      <View style={styles.tabGrid}>
        {items.map((item) => {
          const active = item.key === activeKey;
          return (
            <Pressable
              key={item.key}
              testID={TEST_IDS.tabItem(item.key)}
              accessibilityRole="tab"
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(item.key)}
              style={({ pressed }) => [
                styles.tabItem,
                active ? styles.tabActive : pressed ? styles.tabPressed : styles.tabInactive,
              ]}
            >
              {({ pressed }) => (
                <View style={styles.tabInner}>
                  <Icon
                    name={item.icon}
                    variant={active ? "bold" : "linear"}
                    size={20}
                    colorToken={active ? "surface" : pressed ? "onPrimary" : "onSurface"}
                  />
                  <Text
                    variant="tabLabel"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={{
                      color: active ? color.surface : pressed ? color.onPrimary : color.onSurface,
                    }}
                  >
                    {item.label}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.bottomFiller, { height: bottomFillerHeight }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  appBarOuter: {
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderColor: color.border,
  },
  appBarGrid: {
    height: 56,
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: color.border,
    gap: 1,
  },
  appBarLeft: {
    width: 56,
    backgroundColor: color.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMark: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  appBarTitleCell: {
    flex: 2,
    backgroundColor: color.surface,
    justifyContent: "center",
    paddingHorizontal: space.md,
  },
  appBarRight: {
    minWidth: 100,
    backgroundColor: color.surface,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: space.sm,
  },
  tabBarWrapper: {
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.border,
  },
  tabGrid: {
    height: 64,
    flexDirection: "row",
    backgroundColor: color.border,
    gap: 1,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xs,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    width: "100%",
  },
  tabActive: {
    backgroundColor: color.onSurface,
  },
  tabInactive: {
    backgroundColor: color.surface,
  },
  tabPressed: {
    backgroundColor: color.primary,
  },
  bottomFiller: {
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.border,
  },
});
