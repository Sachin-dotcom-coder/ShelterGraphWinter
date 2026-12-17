import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

describe("Design and isolation lint rules (A6, H1)", () => {
  const cwd = path.resolve(__dirname, "../..");
  const eslint = new ESLint({ cwd });

  it("rejects raw borderRadius, hex colors, elevation, fontWeight, and android_ripple under src/", async () => {
    const badCode = `
      import { Animated, Pressable, StyleSheet, View } from "react-native";
      export function BadBox() {
        console.log("leaking");
        return <Pressable android_ripple={{ color: "#fff" }}><View style={styles.box} /></Pressable>;
      }
      const styles = StyleSheet.create({
        box: {
          backgroundColor: "#FFFFFF",
          borderRadius: 8,
          elevation: 2,
          fontWeight: "700",
        },
      });
    `;
    const [result] = await eslint.lintText(badCode, {
      filePath: path.join(cwd, "src/components/ui/BadSample.tsx"),
    });
    const messages = result?.messages.map((m) => m.message) ?? [];
    expect(messages.some((m) => m.includes("raw hex color"))).toBe(true);
    expect(messages.some((m) => m.includes("raw borderRadius"))).toBe(true);
    expect(messages.some((m) => m.includes("Shadows and elevations"))).toBe(true);
    expect(messages.some((m) => m.includes("fontWeight/fontFamily"))).toBe(true);
    expect(messages.some((m) => m.includes("android_ripple"))).toBe(true);
    expect(messages.some((m) => m.includes("Animations are banned"))).toBe(true);
    expect(messages.some((m) => m.includes("console.log is forbidden"))).toBe(true);
  }, 20000);

  it("forbids features/lab from importing coordinator mutations (H1)", async () => {
    const badLab = `import { approve } from "../coordinator/mutations"; export const x = approve;`;
    const [result] = await eslint.lintText(badLab, {
      filePath: path.join(cwd, "src/features/lab/BadLab.tsx"),
    });
    const messages = result?.messages.map((m) => m.message) ?? [];
    expect(messages.some((m) => m.includes("Resilience Lab must never import"))).toBe(true);
  });

  it("forbids importing react-native-maps outside *.native.tsx while allowing type imports", async () => {
    const badWebMap = `import MapView from "react-native-maps"; export const M = MapView;`;
    const [badResult] = await eslint.lintText(badWebMap, {
      filePath: path.join(cwd, "src/features/map/BadWebMap.tsx"),
    });
    const badMsgs = badResult?.messages.map((m) => m.message) ?? [];
    expect(badMsgs.some((m) => m.includes("react-native-maps is native-only"))).toBe(true);

    const okTypeOnly = `import type { Region } from "react-native-maps"; export type R = Region;`;
    const [okResult] = await eslint.lintText(okTypeOnly, {
      filePath: path.join(cwd, "src/features/map/GoodTypeOnly.ts"),
    });
    const okErrors = okResult?.messages.filter((m) => m.severity === 2) ?? [];
    expect(okErrors).toEqual([]);
  });
});
