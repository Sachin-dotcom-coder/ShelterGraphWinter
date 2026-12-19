import React from "react";
import { Platform } from "react-native";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Text } from "@/components/ui/Text";
import { focusForScreenReader } from "@/lib/a11y";
import { useLanguageStore } from "@/state/languageStore";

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

  it("hides demo console and dev panel when EXPO_PUBLIC_ENABLE_DEV_PANEL and EXPO_PUBLIC_USE_MOCKS are false (APK-B4)", async () => {
    vi.resetModules();
    vi.stubEnv("EXPO_PUBLIC_ENABLE_DEV_PANEL", "false");
    vi.stubEnv("EXPO_PUBLIC_USE_MOCKS", "false");
    try {
      const [{ default: IsolatedWelcome }, { AuthProvider: IsolatedAuthProvider }] =
        await Promise.all([import("../../src/app/index"), import("../../src/auth/AuthProvider")]);
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const html = renderToStaticMarkup(
        <QueryClientProvider client={qc}>
          <IsolatedAuthProvider>
            <IsolatedWelcome />
          </IsolatedAuthProvider>
        </QueryClientProvider>,
      );
      expect(html).toContain("Live API");
      expect(html).not.toContain("Demo console");
      expect(html).not.toContain("Developer options");
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
