import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ICON_NAMES, isKnownIconName, resolveIconColor } from "../../src/components/ui/Icon";
import { color } from "../../src/theme/tokens";

describe("Phosphor icon pipeline (v3)", () => {
  it("contains every icon referenced in design.md vocabulary table", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const content = fs.readFileSync(designPath, "utf8");
    const tableSection = content.split("## 9. Iconography")[1]?.split("## 10. Imagery")[0] ?? "";
    const matches = Array.from(
      tableSection.matchAll(/\|\s*[^|]+\|\s*`([a-z0-9-]+)`(?:\s*\/\s*`([a-z0-9-]+)`)?/g),
    ).flatMap((m) => [m[1]!, ...(m[2] ? [m[2]] : [])]);

    expect(matches.length).toBeGreaterThanOrEqual(20);
    for (const iconName of matches) {
      expect(isKnownIconName(iconName), `Missing icon from design.md: ${iconName}`).toBe(true);
    }
  });

  it("rejects unknown icon names via isKnownIconName", () => {
    expect(isKnownIconName("nonexistent-phosphor-icon")).toBe(false);
    expect(ICON_NAMES.length).toBeGreaterThan(30);
  });

  it("resolves icon colors strictly from design tokens", () => {
    expect(resolveIconColor("default")).toBe(color.onSurface);
    expect(resolveIconColor("muted")).toBe(color.onSurfaceVariant);
    expect(resolveIconColor("inverse")).toBe(color.onPrimary);
    expect(resolveIconColor("primary")).toBe(color.primary);
    expect(resolveIconColor("default", "onPrimary")).toBe(color.onPrimary);
  });
});
