import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildTokensFromMarkdown,
  emToPx,
  generateTokensSource,
  lineHeightToPx,
  stripPx,
} from "../../scripts/gen-tokens";

describe("token generator (A5)", () => {
  it("converts px, em letter-spacing, and unitless line-height accurately", () => {
    expect(stripPx("16px")).toBe(16);
    expect(emToPx("0.1em", 10)).toBe(1);
    expect(emToPx("-0.04em", 144)).toBe(-5.76);
    expect(lineHeightToPx(0.8, 144)).toBe(115.2);
    expect(lineHeightToPx(1.6, 16)).toBe(25.6);
  });

  it("parses design.md front matter and resolves component token references", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const markdown = fs.readFileSync(designPath, "utf8");
    const tokens = buildTokensFromMarkdown(markdown);

    expect(tokens.colors.primary).toBe("#E30613");
    expect(tokens.colors.surface).toBe("#F5F5F5");
    expect(tokens.typography.displayXl?.lineHeight).toBe(115.2);
    expect(tokens.typography.displayXl?.letterSpacing).toBe(-5.76);
    expect(tokens.typography.labelUppercase?.letterSpacing).toBe(1);
    expect(tokens.components.buttonPrimary?.backgroundColor).toBe("#E30613");
    expect(tokens.components.card?.padding).toBe(16);
    expect(tokens.components.card?.rounded).toBe(0);
  });

  it("keeps tokens.generated.ts in sync with design.md", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const generatedPath = path.resolve(__dirname, "../../src/theme/tokens.generated.ts");
    const expected = generateTokensSource(fs.readFileSync(designPath, "utf8"));
    const actual = fs.readFileSync(generatedPath, "utf8");
    expect(actual).toBe(expected);
  });
});
