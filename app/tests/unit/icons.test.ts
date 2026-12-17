import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOLAR_ICON_NAMES } from "../../assets/icons/solar";
import { isKnownIconName, resolveIconColor } from "../../src/components/ui/Icon";
import { color } from "../../src/theme/tokens";

describe("Solar icon pipeline (A4)", () => {
  it("contains every icon referenced in design.md vocabulary table", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const content = fs.readFileSync(designPath, "utf8");
    const tableSection = content.split("## Iconography")[1]?.split("## Screens")[0] ?? "";
    const matches = Array.from(tableSection.matchAll(/\|\s*`([a-z0-9-]+)`/g)).map((m) => m[1]!);

    expect(matches.length).toBeGreaterThanOrEqual(15);
    for (const iconName of matches) {
      expect(isKnownIconName(iconName), `Missing icon from design.md: ${iconName}`).toBe(true);
    }
  });

  it("rejects unknown icon names via isKnownIconName", () => {
    expect(isKnownIconName("nonexistent-solar-icon")).toBe(false);
    expect(SOLAR_ICON_NAMES.length).toBeGreaterThan(30);
  });

  it("resolves icon colors strictly from design tokens", () => {
    expect(resolveIconColor("default")).toBe(color.onSurface);
    expect(resolveIconColor("muted")).toBe(color.onSurfaceVariant);
    expect(resolveIconColor("inverse")).toBe(color.surface);
    expect(resolveIconColor("primary")).toBe(color.primary);
    expect(resolveIconColor("default", "onPrimary")).toBe(color.onPrimary);
  });
});
