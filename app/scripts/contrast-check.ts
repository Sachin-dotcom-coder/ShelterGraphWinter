import fs from "node:fs";
import path from "node:path";

interface TokensShape {
  colors: Record<string, string>;
}

function loadGeneratedTokens(): TokensShape {
  const tokensPath = path.resolve(import.meta.dirname, "..", "src", "theme", "tokens.generated.ts");
  const raw = fs.readFileSync(tokensPath, "utf8");
  const match = raw.match(/export const generatedTokens = ([\s\S]+?) as const;/);
  if (!match || !match[1]) {
    throw new Error("Could not parse generatedTokens from src/theme/tokens.generated.ts");
  }
  return JSON.parse(match[1]) as TokensShape;
}

interface ContrastCheckPair {
  label: string;
  fgName: string;
  fgHex: string;
  bgName: string;
  bgHex: string;
  minRatio: number;
  kind: "text" | "ui";
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    return [r, g, b];
  }
  if (clean.length !== 6) {
    throw new Error(`Unsupported hex color format: ${hex}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r8, g8, b8] = parseHex(hex);
  const channel = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = channel(r8);
  const g = channel(g8);
  const b = channel(b8);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const { colors: c } = loadGeneratedTokens();

const PAIRS: ContrastCheckPair[] = [
  {
    label: "on-surface / surface",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "surface",
    bgHex: c.surface!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / surface-alt",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "surface-alt",
    bgHex: c.surfaceAlt!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-variant / surface",
    fgName: "on-surface-variant",
    fgHex: c.onSurfaceVariant!,
    bgName: "surface",
    bgHex: c.surface!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-variant / surface-alt",
    fgName: "on-surface-variant",
    fgHex: c.onSurfaceVariant!,
    bgName: "surface-alt",
    bgHex: c.surfaceAlt!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / ice",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "ice",
    bgHex: c.ice!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / amber-soft",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "amber-soft",
    bgHex: c.amberSoft!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / success-soft",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "success-soft",
    bgHex: c.successSoft!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / danger-soft",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "danger-soft",
    bgHex: c.dangerSoft!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "white / primary",
    fgName: "on-primary",
    fgHex: c.onPrimary!,
    bgName: "primary",
    bgHex: c.primary!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "white / navy",
    fgName: "on-navy",
    fgHex: c.onNavy!,
    bgName: "navy",
    bgHex: c.navy!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "white / blue",
    fgName: "on-primary",
    fgHex: c.onPrimary!,
    bgName: "blue",
    bgHex: c.blue!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "navy / ice-strong",
    fgName: "navy",
    fgHex: c.navy!,
    bgName: "ice-strong",
    bgHex: c.iceStrong!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "navy / ice",
    fgName: "navy",
    fgHex: c.navy!,
    bgName: "ice",
    bgHex: c.ice!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "navy / navy-soft",
    fgName: "navy",
    fgHex: c.navy!,
    bgName: "navy-soft",
    bgHex: c.navySoft!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "danger / danger-soft",
    fgName: "danger",
    fgHex: c.danger!,
    bgName: "danger-soft",
    bgHex: c.dangerSoft!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "border / surface",
    fgName: "border",
    fgHex: c.border!,
    bgName: "surface",
    bgHex: c.surface!,
    minRatio: 3.0,
    kind: "ui",
  },
  {
    label: "border / surface-alt",
    fgName: "border",
    fgHex: c.border!,
    bgName: "surface-alt",
    bgHex: c.surfaceAlt!,
    minRatio: 3.0,
    kind: "ui",
  },
];

export function runContrastAudit(): {
  rows: (ContrastCheckPair & { ratio: number; pass: boolean })[];
  allPassed: boolean;
} {
  const rows = PAIRS.map((pair) => {
    const ratio = contrastRatio(pair.fgHex, pair.bgHex);
    return {
      ...pair,
      ratio,
      pass: ratio >= pair.minRatio,
    };
  });
  return {
    rows,
    allPassed: rows.every((r) => r.pass),
  };
}

function main() {
  const { rows, allPassed } = runContrastAudit();
  const header = "| Pair | Foreground | Background | Ratio | Threshold | Status |";
  const sep = "|---|---|---|---|---|---|";
  const mdRows = rows.map(
    (r) =>
      `| ${r.label} | \`${r.fgHex}\` (\`${r.fgName}\`) | \`${r.bgHex}\` (\`${r.bgName}\`) | ${r.ratio.toFixed(2)} : 1 | >= ${r.minRatio.toFixed(1)}:1 | ${r.pass ? "Pass" : "FAIL"} |`,
  );

  console.log([header, sep, ...mdRows].join("\n"));

  if (process.argv.includes("--write-doc")) {
    const repoRoot = path.resolve(import.meta.dirname, "..", "..");
    const docPath = path.join(repoRoot, "docs", "a11y-audit.md");
    const doc = `# Accessibility & Contrast Audit (Theme v2 / THEME-6)

## Color Contrast Ratios
Measured using WCAG 2.1 relative luminance formula against \`design.md\` v2 tokens via \`node app/scripts/contrast-check.ts\`:

${[header, sep, ...mdRows].join("\n")}

## Non-Color, Touch Target, and Multilingual Accessibility Compliance
- Every status (\`StatusBadge\`), urgency (\`UrgencyBadge\`), and capacity indicator (\`ShelterCard\` + \`ProgressBar\`) pairs a Solar icon + concise text/mono label.
- Primary red (\`#E30613\`) is reserved for the single primary CTA per screen, selected map marker ring, and user location dot. Errors and validation states use darker \`danger\` (\`#B3141B\`) with \`danger-soft\` backgrounds and a \`danger-circle\` / \`danger-triangle\` icon.
- Interactive elements (\`ButtonPrimary\`, \`ButtonSecondary\`, \`ButtonText\`, \`ChipStrip\`, \`Stepper\`, \`Checkbox\`, \`TabBar\`, \`LanguageToggle\`) enforce \`minHeight >= 48\` and \`minWidth >= 48\` (\`IconButton\` 44 px visual with \`hitSlop >= 4\` -> >= 48 dp target).
- Minimum font size is **12 px** across every typography token (\`label\`, \`caption\`, \`monoData\`, \`tabLabel\`). Hindi uses Noto Sans Devanagari with \`letterSpacing: 0\` and \`lineHeight >= fontSize * 1.5\`.
- Bottom sheet focus moves safely to the sheet title via \`focusForScreenReader\` (web DOM \`.focus()\` with \`tabIndex={-1}\`, Android/iOS \`AccessibilityInfo.setAccessibilityFocus\`).
- TalkBack reads Hindi cleanly when a Hindi TTS voice is installed on the Android device; numeric values use Latin digits (\`hi-IN-u-nu-latn\`) in JetBrains Mono.
- Responder pickup screen enables \`expo-screen-capture\` \`usePreventScreenCapture()\` (\`FLAG_SECURE\` on Android).
`;
    fs.writeFileSync(docPath, doc, "utf8");
    console.log(`\nUpdated ${path.relative(repoRoot, docPath)}`);
  }

  if (!allPassed) {
    console.error("\nContrast check FAILED: one or more pairs fell below WCAG threshold.");
    process.exit(1);
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isDirectRun) {
  main();
}
