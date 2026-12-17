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
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { Icon, type IconVariant } from "./Icon";
import { Text } from "./Text";
import type { SolarIconName } from "../../../assets/icons/solar";

interface RedGuardContextValue {
  registerPrimary(): () => void;
}

const RedGuardContext = createContext<RedGuardContextValue | null>(null);

export function ScreenRedGuardProvider({ children }: { children: ReactNode }): ReactElement {
  const countRef = useRef(0);
  const registerPrimary = useCallback(() => {
    countRef.current += 1;
    const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
    if (isDev && countRef.current > 1) {
      console.warn(
        `[DesignRule] Mounted ${countRef.current} ButtonPrimary instances in one screen; design.md allows at most one red CTA per screen.`,
      );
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
  icon?: SolarIconName;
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
    onPress();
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
  iconVariant = "linear",
  testID,
  accessibilityLabel,
  style,
  fullWidth = true,
}: ButtonProps): ReactElement {
  const guard = useContext(RedGuardContext);
  useEffect(() => guard?.registerPrimary(), [guard]);

  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? "WORKING…" : label;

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
        style,
      ]}
    >
      {icon && !loading ? (
        <Icon
          name={icon}
          variant={iconVariant}
          size={20}
          colorToken={isDisabled ? "onSurfaceVariant" : "onPrimary"}
        />
      ) : null}
      <Text
        variant="labelUppercase"
        style={{
          color: isDisabled ? color.onSurfaceVariant : color.onPrimary,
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
  iconVariant = "linear",
  testID,
  accessibilityLabel,
  style,
  fullWidth = true,
}: ButtonProps): ReactElement {
  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? "WORKING…" : label;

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
        style,
      ]}
    >
      {({ pressed }) => (
        <View style={styles.innerRow}>
          {icon && !loading ? (
            <Icon
              name={icon}
              variant={iconVariant}
              size={20}
              colorToken={isDisabled ? "onSurfaceVariant" : pressed ? "onPrimary" : "onSurface"}
            />
          ) : null}
          <Text
            variant="labelUppercase"
            style={{
              color: isDisabled
                ? color.onSurfaceVariant
                : pressed
                  ? color.onPrimary
                  : color.onSurface,
            }}
            numberOfLines={2}
          >
            {displayLabel}
          </Text>
        </View>
      )}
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
  iconVariant = "linear",
  testID,
  accessibilityLabel,
  style,
}: Omit<ButtonProps, "fullWidth">): ReactElement {
  const { isDisabled, handlePress } = usePressGuard(onPress, pressLockMs, disabled, loading);
  const displayLabel = loading ? "WORKING…" : label;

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
        style,
      ]}
    >
      {({ pressed }) => (
        <View style={styles.innerRow}>
          {icon && !loading ? (
            <Icon
              name={icon}
              variant={iconVariant}
              size={16}
              colorToken={isDisabled ? "onSurfaceVariant" : pressed ? "onPrimary" : "onSurface"}
            />
          ) : null}
          <Text
            variant="labelUppercase"
            style={{
              color: isDisabled
                ? color.onSurfaceVariant
                : pressed
                  ? color.onPrimary
                  : color.onSurface,
            }}
          >
            {displayLabel}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: SolarIconName;
  iconVariant?: IconVariant;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel: string;
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  iconVariant = "linear",
  onPress,
  disabled = false,
  testID,
  accessibilityLabel,
  bordered = true,
  style,
}: IconButtonProps): ReactElement {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        bordered ? styles.iconButtonBordered : undefined,
        disabled ? styles.disabledButton : pressed ? styles.secondaryPressed : undefined,
        style,
      ]}
    >
      {({ pressed }) => (
        <Icon
          name={icon}
          variant={iconVariant}
          size={20}
          colorToken={disabled ? "onSurfaceVariant" : pressed ? "onPrimary" : "onSurface"}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.none,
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
    backgroundColor: color.primary,
  },
  primaryPressed: {
    backgroundColor: color.onSurface,
  },
  secondaryButton: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
  },
  secondaryPressed: {
    backgroundColor: color.primary,
    borderWidth: 1,
    borderColor: color.border,
  },
  disabledButton: {
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  textButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.none,
    alignItems: "center",
    justifyContent: "center",
  },
  textButtonPressed: {
    backgroundColor: color.primary,
  },
  iconButton: {
    width: 40,
    height: 40,
    minWidth: 40,
    minHeight: 40,
    backgroundColor: color.surface,
    borderRadius: radius.none,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonBordered: {
    borderWidth: 1,
    borderColor: color.border,
  },
});
