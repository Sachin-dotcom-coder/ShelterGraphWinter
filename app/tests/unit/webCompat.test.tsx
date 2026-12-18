import React from "react";
import { Platform } from "react-native";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BottomSheet } from "../../src/components/ui/BottomSheet";
import { Text } from "../../src/components/ui/Text";
import { focusForScreenReader } from "../../src/lib/a11y";
import { useLanguageStore } from "../../src/state/languageStore";

describe("Web compatibility (WEB-2, WEB-5)", () => {
  it("renders BottomSheet cleanly with Platform.OS set to web without throwing", () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    try {
      const html = renderToStaticMarkup(
        <BottomSheet visible title="Shelter Details" onClose={() => {}}>
          <Text>Body content</Text>
        </BottomSheet>,
      );
      expect(html).toContain("Shelter Details");
      expect(html).toContain("Body content");
      expect(html).toContain('tabindex="-1"');

      const focusSpy = vi.fn();
      focusForScreenReader({ current: { focus: focusSpy } });
      expect(focusSpy).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(Platform, "OS", { value: originalOs, configurable: true });
    }
  });

  it("hydrates language synchronously on web without blocking on IndexedDB", async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    try {
      useLanguageStore.setState({ hydrated: false });
      await useLanguageStore.getState().hydrate();
      expect(useLanguageStore.getState().hydrated).toBe(true);
    } finally {
      Object.defineProperty(Platform, "OS", { value: originalOs, configurable: true });
    }
  });
});
