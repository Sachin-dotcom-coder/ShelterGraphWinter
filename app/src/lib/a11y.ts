import { AccessibilityInfo, findNodeHandle, Platform } from "react-native";
import type { RefObject } from "react";

interface FocusableHandle {
  focus?: () => void;
}

/**
 * Moves screen-reader focus to an element. Safe on web, Android and iOS.
 */
export function focusForScreenReader(ref: RefObject<unknown>): void {
  const current = ref.current;
  if (!current) return;

  if (Platform.OS === "web") {
    (current as FocusableHandle).focus?.();
    return;
  }

  const node = findNodeHandle(current as Parameters<typeof findNodeHandle>[0]);
  if (node) {
    AccessibilityInfo.setAccessibilityFocus(node);
  }
}
