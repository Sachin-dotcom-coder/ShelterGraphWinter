import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { reportUiError } from "@/lib/logger";
import { color, componentRecipes, getElevationStyle, radius, space } from "@/theme/tokens";
import { Icon, type WinterIconName, type IconVariant } from "./Icon";
import { Text } from "./Text";

const RedGuardContext = createContext<{ registerPrimary: () => () => void } | null>(null);

/**
 * Wraps press handlers so unexpected synchronous or async errors fail safely
 * without terminating the React tree (design.md §7.2 / SAFE-2).
 */
export function guardPressHandler<A extends unknown[]>(
  fn: (...args: A) => unknown,
  context = "press",
): (...args: A) => void {
  return (...args: A) => {
    try {
      const result = fn(...args);
      if (result && typeof (result as Promise<unknown>).catch === "function") {
        void (result as Promise<unknown>).catch((err) => {
          reportUiError(context, err);
        });
      }
    } catch (err) {
      reportUiError(context, err);
    }
  };
}

export function ScreenRedGuardProvider({ children }: { children: ReactNode }): ReactElement {
  const countRef = useRef(0);
  const registerPrimary = useCallback(() => {
    countRef.current += 1;
    const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
    if (countRef.current > 1 && isDev) {
      console.warn("[DesignGuard] More than one ButtonPrimary mounted in the same screen.");
    }
    return () => {
      countRef.current = Math.max(0, countRef.current - 1);
    };
  }, []);

  return (
    <RedGuardContext.Provider value={{ registerPrimary }}>{children}</RedGuardContext.Provider>
  );
}

export interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  pressLockMs?: number;
  icon?: WinterIconName;
  iconVariant?: IconVariant;
  testID?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

function usePressGuard(
  onPress: () => void,
  pressLockMs: number,
  disabled: boolean,
  loading: boolean,
) {
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handlePress = useCallback(() => {
    if (disabled || loading || locked) return;
    if (pressLockMs > 0) {
      setLocked(true);
      timerRef.current = setTimeout(() => setLocked(false), pressLockMs);
    }
    guardPressHandler(onPress)();
  }, [disabled, loading, locked, onPress, pressLockMs]);

  return { isDisabled: disabled || loading || locked, handlePress };
}

export function ButtonPrimary({
  label,
  onPress,
  disabled = false,
  loading = false,
  pressLockMs = 1000,
  icon,
  iconVariant = "duotone",
  testID,
  accessibilityLabel,
  style,
  fullWidth = true,
}: ButtonProps): ReactElement {
  const { t } = useTranslation();
  const guard = useContext(RedGuardContext);
  useEffect(() => guard?.registerPrimary(), [guard]);

  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? t("btn.working") : label;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? displayLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.baseButton,
        fullWidth ? styles.fullWidth : undefined,
        isDisabled ? styles.disabledButton : pressed ? styles.primaryPressed : styles.primaryButton,
        pressed && !isDisabled ? styles.pressedScale : undefined,
        style,
      ]}
    >
      {icon && !loading ? (
        <Icon
          name={icon}
          variant={iconVariant}
          size={18}
          colorToken={isDisabled ? "onSurfaceMuted" : "onPrimary"}
        />
      ) : null}
      <Text
        variant="button"
        style={{
          color: isDisabled ? color.onSurfaceMuted : color.onPrimary,
        }}
        numberOfLines={2}
      >
        {displayLabel}
      </Text>
    </Pressable>
  );
}

export function ButtonSecondary({
  label,
  onPress,
  disabled = false,
  loading = false,
  pressLockMs = 400,
  icon,
  iconVariant = "duotone",
  testID,
  accessibilityLabel,
  style,
  fullWidth = true,
}: ButtonProps): ReactElement {
  const { t } = useTranslation();
  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? t("btn.working") : label;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? displayLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.baseButton,
        fullWidth ? styles.fullWidth : undefined,
        isDisabled
          ? styles.disabledButton
          : pressed
            ? styles.secondaryPressed
            : styles.secondaryButton,
        pressed && !isDisabled ? styles.pressedScale : undefined,
        style,
      ]}
    >
      <View style={styles.innerRow}>
        {icon && !loading ? (
          <Icon
            name={icon}
            variant={iconVariant}
            size={18}
            colorToken={isDisabled ? "onSurfaceMuted" : "primaryStrong"}
          />
        ) : null}
        <Text
          variant="button"
          style={{
            color: isDisabled ? color.onSurfaceMuted : color.primaryStrong,
          }}
          numberOfLines={2}
        >
          {displayLabel}
        </Text>
      </View>
    </Pressable>
  );
}

export function ButtonText({
  label,
  onPress,
  disabled = false,
  loading = false,
  pressLockMs = 300,
  icon,
  iconVariant = "duotone",
  testID,
  accessibilityLabel,
  style,
}: Omit<ButtonProps, "fullWidth">): ReactElement {
  const { t } = useTranslation();
  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? t("btn.working") : label;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? displayLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.textButton,
        pressed && !isDisabled ? styles.textButtonPressed : undefined,
        pressed && !isDisabled ? styles.pressedScale : undefined,
        style,
      ]}
    >
      {({ pressed }) => (
        <View style={styles.innerRow}>
          {icon && !loading ? (
            <Icon
              name={icon}
              variant={iconVariant}
              size={14}
              colorToken={isDisabled ? "onSurfaceMuted" : "primaryStrong"}
            />
          ) : null}
          <Text
            variant="labelMd"
            style={[
              {
                color: isDisabled ? color.onSurfaceMuted : color.primaryStrong,
              },
              pressed && !isDisabled ? styles.textPressedUnderline : undefined,
            ]}
          >
            {displayLabel}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: WinterIconName;
  iconVariant?: IconVariant;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel: string;
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  iconVariant = "duotone",
  onPress,
  active = false,
  disabled = false,
  testID,
  accessibilityLabel,
  style,
}: IconButtonProps): ReactElement {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      hitSlop={4}
      onPress={guardPressHandler(onPress)}
      style={({ pressed }) => [
        styles.iconButton,
        disabled
          ? styles.disabledIconButton
          : active
            ? styles.iconButtonActive
            : pressed
              ? styles.iconButtonPressed
              : undefined,
        pressed && !disabled ? styles.pressedScale : undefined,
        style,
      ]}
    >
      <Icon
        name={icon}
        variant={iconVariant}
        size={22}
        colorToken={disabled ? "onSurfaceMuted" : active ? "onPrimary" : "primaryStrong"}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  fullWidth: {
    width: "100%",
  },
  innerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  primaryButton: {
    backgroundColor: color.primaryStrong,
    ...getElevationStyle("cta"),
  },
  primaryPressed: {
    backgroundColor: componentRecipes.buttonPrimary.pressedBackground as string,
  },
  secondaryButton: {
    backgroundColor: color.tintPrimary,
  },
  secondaryPressed: {
    backgroundColor: componentRecipes.buttonSecondary.pressedBackground as string,
  },
  disabledButton: {
    backgroundColor: color.surfaceAlt2,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
  textButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: space.xs,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  textButtonPressed: {
    backgroundColor: color.tintPrimary,
  },
  textPressedUnderline: {
    textDecorationLine: "underline",
  },
  iconButton: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    backgroundColor: color.surfaceAlt,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    ...getElevationStyle("iconButton"),
  },
  iconButtonActive: {
    backgroundColor: color.primaryStrong,
  },
  iconButtonPressed: {
    backgroundColor: color.surfaceAlt2,
  },
  disabledIconButton: {
    backgroundColor: color.surfaceAlt2,
  },
});
