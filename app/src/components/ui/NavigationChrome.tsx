import type { ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, radius, space } from "@/theme/tokens";
import { TEST_IDS } from "@/testing/ids";
import { Badge } from "./Badges";
import { IconButton } from "./Button";
import { Icon } from "./Icon";
import { LanguageToggle } from "./LanguageToggle";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

export type RoleLabel = "COMMUNITY" | "COORDINATOR" | "RESPONDER";

const ROLE_KEY: Record<RoleLabel, string> = {
  COMMUNITY: "label.community",
  COORDINATOR: "label.coordinator",
  RESPONDER: "label.responder",
};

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
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const showRoleTag = Boolean(role && role !== "COMMUNITY");

  return (
    <View style={[styles.appBarOuter, { paddingTop: insets.top }]} testID={TEST_IDS.topAppBar}>
      <View style={styles.appBarRow}>
        <View style={styles.appBarLeft}>
          {leftAction ??
            (onBack ? (
              <IconButton
                icon="alt-arrow-left"
                onPress={onBack}
                testID={TEST_IDS.topAppBarBack}
                accessibilityLabel={t("btn.back")}
              />
            ) : (
              <View style={styles.brandMark}>
                <Icon name="home-2" variant="bold" size={20} colorToken="navy" />
              </View>
            ))}
        </View>
        <View style={styles.appBarTitleCell}>
          <Text variant="headlineMd" tone="navy" numberOfLines={1}>
            {title}
          </Text>
          {showRoleTag && role ? (
            <Badge label={t(ROLE_KEY[role])} pillTone="ice" testID={TEST_IDS.roleChip} />
          ) : null}
        </View>
        <View style={styles.appBarRight}>{rightAction ?? <LanguageToggle />}</View>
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
  const bottomFillerHeight = Math.max(insets.bottom, space.sm);

  return (
    <View
      style={[styles.tabBarWrapper, { paddingBottom: bottomFillerHeight }]}
      testID={TEST_IDS.tabBar}
    >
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
                active ? styles.tabActive : pressed ? styles.tabPressed : undefined,
              ]}
            >
              <View style={styles.tabInner}>
                <Icon
                  name={item.icon}
                  variant={active ? "bold" : "linear"}
                  size={20}
                  colorToken={active ? "navy" : "onSurfaceVariant"}
                />
                <Text
                  variant="tabLabel"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{
                    color: active ? color.navy : color.onSurfaceVariant,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  appBarOuter: {
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
  },
  appBarRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  appBarLeft: {
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: color.ice,
    alignItems: "center",
    justifyContent: "center",
  },
  appBarTitleCell: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  appBarRight: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  tabBarWrapper: {
    backgroundColor: color.surfaceAlt,
    borderTopWidth: 1,
    borderColor: color.borderSubtle,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space.sm,
    paddingHorizontal: space.sm,
  },
  tabGrid: {
    minHeight: 60,
    flexDirection: "row",
    gap: space.xs,
  },
  tabItem: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    width: "100%",
  },
  tabActive: {
    backgroundColor: color.navySoft,
  },
  tabPressed: {
    backgroundColor: color.ice,
  },
});
