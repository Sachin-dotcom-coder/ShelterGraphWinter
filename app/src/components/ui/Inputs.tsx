import { useState, type ReactElement } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { color, radius, space } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";
import { ChipStrip } from "./ChipStrip";
import { Icon } from "./Icon";
import { NoticeBanner } from "./NoticeBanner";
import { Text } from "./Text";

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string;
  testID?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({
  label,
  error,
  placeholder,
  testID,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps): ReactElement {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.fieldWrap, containerStyle]}>
      <Text variant="labelUppercase">{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        placeholder={placeholder ? placeholder.toUpperCase() : undefined}
        placeholderTextColor={color.onSurfaceVariant}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          getTypographyStyle("labelUppercase"),
          focused ? styles.inputFocused : undefined,
        ]}
        {...rest}
      />
      {error ? <NoticeBanner variant="error" message={error} /> : null}
    </View>
  );
}

export interface StepperProps {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  testID?: string;
  minusTestID?: string;
  plusTestID?: string;
}

export function Stepper({
  label,
  value,
  min = 1,
  max = 20,
  onChange,
  testID,
  minusTestID,
  plusTestID,
}: StepperProps): ReactElement {
  const canDec = value > min;
  const canInc = value < max;

  return (
    <View style={styles.fieldWrap} testID={testID}>
      {label ? <Text variant="labelUppercase">{label}</Text> : null}
      <View style={styles.stepperStrip}>
        <Pressable
          testID={minusTestID}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label ?? "value"}`}
          accessibilityState={{ disabled: !canDec }}
          disabled={!canDec}
          onPress={() => {
            if (canDec) onChange(value - 1);
          }}
          style={({ pressed }) => [
            styles.stepperBtn,
            !canDec
              ? styles.stepperDisabled
              : pressed
                ? styles.stepperPressed
                : styles.stepperActive,
          ]}
        >
          {({ pressed }) => (
            <Icon
              name="minus"
              size={20}
              colorToken={!canDec ? "onSurfaceVariant" : pressed ? "onPrimary" : "onSurface"}
            />
          )}
        </Pressable>

        <View
          style={styles.stepperValueCell}
          accessible
          accessibilityLabel={`${label ?? "Count"}: ${value}`}
        >
          <Text variant="headlineLg" style={styles.stepperValueText}>
            {String(value).padStart(2, "0")}
          </Text>
        </View>

        <Pressable
          testID={plusTestID}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label ?? "value"}`}
          accessibilityState={{ disabled: !canInc }}
          disabled={!canInc}
          onPress={() => {
            if (canInc) onChange(value + 1);
          }}
          style={({ pressed }) => [
            styles.stepperBtn,
            !canInc
              ? styles.stepperDisabled
              : pressed
                ? styles.stepperPressed
                : styles.stepperActive,
          ]}
        >
          {({ pressed }) => (
            <Icon
              name="add"
              size={20}
              colorToken={!canInc ? "onSurfaceVariant" : pressed ? "onPrimary" : "onSurface"}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
  testID,
  style,
}: CheckboxProps): ReactElement {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => [
        styles.checkboxRow,
        pressed && !disabled ? styles.checkboxRowPressed : undefined,
        style,
      ]}
    >
      <View
        style={[
          styles.checkboxBox,
          checked ? styles.checkboxBoxChecked : styles.checkboxBoxUnchecked,
        ]}
      >
        {checked ? <Icon name="check" variant="bold" size={16} colorToken="surface" /> : null}
      </View>
      <Text variant="labelUppercase" style={styles.checkboxLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface ToggleStripProps {
  label?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
  testID?: string;
}

export function ToggleStrip({
  label,
  value,
  onChange,
  onLabel = "ON",
  offLabel = "OFF",
  disabled = false,
  testID,
}: ToggleStripProps): ReactElement {
  return (
    <View style={styles.fieldWrap}>
      {label ? <Text variant="labelUppercase">{label}</Text> : null}
      <ChipStrip
        mode="single"
        testID={testID}
        value={value ? "on" : "off"}
        onChange={(next) => onChange(next === "on")}
        options={[
          { value: "on", label: onLabel, disabled },
          { value: "off", label: offLabel, disabled },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fieldWrap: {
    gap: space.xs,
  },
  input: {
    minHeight: 44,
    backgroundColor: color.surfaceAlt,
    color: color.onSurface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.none,
    paddingHorizontal: space.md,
  },
  inputFocused: {
    borderColor: color.primary,
    borderWidth: 1,
  },
  stepperStrip: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.border,
    gap: 1,
    minHeight: 48,
  },
  stepperBtn: {
    width: 56,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperActive: {
    backgroundColor: color.surface,
  },
  stepperPressed: {
    backgroundColor: color.primary,
  },
  stepperDisabled: {
    backgroundColor: color.surfaceMuted,
  },
  stepperValueCell: {
    flex: 1,
    minHeight: 48,
    backgroundColor: color.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.md,
  },
  stepperValueText: {
    textAlign: "center",
  },
  checkboxRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
  },
  checkboxRowPressed: {
    backgroundColor: color.surfaceMuted,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxBoxUnchecked: {
    backgroundColor: color.surfaceAlt,
  },
  checkboxBoxChecked: {
    backgroundColor: color.onSurface,
  },
  checkboxLabel: {
    flex: 1,
  },
});
