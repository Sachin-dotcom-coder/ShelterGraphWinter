import { useEffect, useRef, type ComponentRef, type ReactElement, type ReactNode } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, overlayScrim, radius, space } from "@/theme/tokens";
import { ButtonPrimary, ButtonText } from "./Button";
import { Text } from "./Text";

export type SheetSnap = "content" | "half" | "full";

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  snap?: SheetSnap;
  children: ReactNode;
  testID?: string;
  confirmAction?: {
    label: string;
    onConfirm: () => void;
    loading?: boolean;
    disabled?: boolean;
    testID?: string;
    cancelLabel?: string;
  };
}

/**
 * Brutalist bottom sheet (D5): opens instantly without easing/slide animations.
 * Uses flat 1px top border, rectangular 40x4 grabber, and overlayScrim backdrop.
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  snap = "content",
  children,
  testID,
  confirmAction,
}: BottomSheetProps): ReactElement | null {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const titleRef = useRef<ComponentRef<typeof View> | null>(null);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    const node = findNodeHandle(titleRef.current);
    if (node) {
      AccessibilityInfo.setAccessibilityFocus(node);
    }
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const maxHeight =
    snap === "full" ? height * 0.9 : snap === "half" ? height * 0.55 : height * 0.78;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          style={[styles.sheet, { maxHeight, paddingBottom: Math.max(insets.bottom, space.md) }]}
        >
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
          </View>
          <View ref={titleRef} accessible accessibilityRole="header" style={styles.headerRow}>
            <Text variant="headlineMd" style={styles.title}>
              {title}
            </Text>
            <ButtonText label="CLOSE" onPress={onClose} />
          </View>
          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.bodyContent}>
            {children}
          </ScrollView>
          {confirmAction ? (
            <View style={styles.confirmFooter}>
              <ButtonPrimary
                label={confirmAction.label}
                onPress={confirmAction.onConfirm}
                loading={confirmAction.loading}
                disabled={confirmAction.disabled}
                pressLockMs={1000}
                testID={confirmAction.testID}
              />
              <ButtonText label={confirmAction.cancelLabel ?? "CANCEL"} onPress={onClose} />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: overlayScrim,
  },
  sheet: {
    backgroundColor: color.surfaceAlt,
    borderTopWidth: 1,
    borderColor: color.border,
    borderRadius: radius.none,
  },
  grabberRow: {
    alignItems: "center",
    paddingTop: space.sm,
    paddingBottom: space.xs,
  },
  grabber: {
    width: 40,
    height: 4,
    backgroundColor: color.onSurface,
    borderRadius: radius.none,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
    borderBottomWidth: 1,
    borderColor: color.border,
  },
  title: {
    flex: 1,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: space.md,
    gap: space.md,
  },
  confirmFooter: {
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderColor: color.border,
    gap: space.xs,
    alignItems: "center",
  },
});
