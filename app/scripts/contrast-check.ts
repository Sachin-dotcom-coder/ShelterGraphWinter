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

function parseHexRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace(/^#/, "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0]! + clean[0]!, 16),
      parseInt(clean[1]! + clean[1]!, 16),
      parseInt(clean[2]! + clean[2]!, 16),
      1,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
      1,
    ];
  }
  if (clean.length === 8) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
      parseInt(clean.slice(6, 8), 16) / 255,
    ];
  }
  throw new Error(`Unsupported hex color format: ${hex}`);
}

export function compositeHex(fgHex: string, baseHex: string): string {
  const [fr, fg, fb, fa] = parseHexRgba(fgHex);
  const [br, bg, bb] = parseHexRgba(baseHex);
  if (fa >= 1) return `#${[fr, fg, fb].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const r = Math.round(fr * fa + br * (1 - fa));
  const g = Math.round(fg * fa + bg * (1 - fa));
  const b = Math.round(fb * fa + bb * (1 - fa));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function relativeLuminance(hex: string): number {
  const [r8, g8, b8] = parseHexRgba(hex);
  const channel = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r8) + 0.7152 * channel(g8) + 0.0722 * channel(b8);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const { colors: c } = loadGeneratedTokens();
const cream = c.surfaceAlt!;
const paper = c.surface!;

const PAIRS: ContrastCheckPair[] = [
  {
    label: "on-surface / surface",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "surface",
    bgHex: paper,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface / surface-alt",
    fgName: "on-surface",
    fgHex: c.onSurface!,
    bgName: "surface-alt",
    bgHex: cream,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-variant / surface",
    fgName: "on-surface-variant",
    fgHex: c.onSurfaceVariant!,
    bgName: "surface",
    bgHex: paper,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-variant / surface-alt",
    fgName: "on-surface-variant",
    fgHex: c.onSurfaceVariant!,
    bgName: "surface-alt",
    bgHex: cream,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-muted / surface",
    fgName: "on-surface-muted",
    fgHex: c.onSurfaceMuted!,
    bgName: "surface",
    bgHex: paper,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-primary / primary-strong",
    fgName: "on-primary",
    fgHex: c.onPrimary!,
    bgName: "primary-strong",
    bgHex: c.primaryStrong!,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "primary-strong / surface-alt",
    fgName: "primary-strong",
    fgHex: c.primaryStrong!,
    bgName: "surface-alt",
    bgHex: cream,
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "positive-ink / tint-positive (over cream)",
    fgName: "positive-ink",
    fgHex: c.positiveInk!,
    bgName: "tint-positive",
    bgHex: compositeHex(c.tintPositive!, cream),
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "heavy-ink / tint-heavy (over cream)",
    fgName: "heavy-ink",
    fgHex: c.heavyInk!,
    bgName: "tint-heavy",
    bgHex: compositeHex(c.tintHeavy!, cream),
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "warm-ink / tint-warm (over cream)",
    fgName: "warm-ink",
    fgHex: c.warmInk!,
    bgName: "tint-warm",
    bgHex: compositeHex(c.tintWarm!, cream),
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "atmospheric-ink / tint-atmospheric (over cream)",
    fgName: "atmospheric-ink",
    fgHex: c.atmosphericInk!,
    bgName: "tint-atmospheric",
    bgHex: compositeHex(c.tintAtmospheric!, cream),
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "on-surface-variant / tint-alert (over cream)",
    fgName: "on-surface-variant",
    fgHex: c.onSurfaceVariant!,
    bgName: "tint-alert",
    bgHex: compositeHex(c.tintAlert!, cream),
    minRatio: 4.5,
    kind: "text",
  },
  {
    label: "alert / tint-alert (icon/non-text UI)",
    fgName: "alert",
    fgHex: c.alert!,
    bgName: "tint-alert",
    bgHex: compositeHex(c.tintAlert!, cream),
    minRatio: 3.0,
    kind: "ui",
  },
  {
    label: "on-primary / primary (icon-only FAB)",
    fgName: "on-primary",
    fgHex: c.onPrimary!,
    bgName: "primary",
    bgHex: c.primary!,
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
    const doc = `# Accessibility & Contrast Audit (Warm Paper v3)

## Color Contrast Ratios
Measured using WCAG 2.1 relative luminance formula against \`design.md\` v3 tokens via \`node app/scripts/contrast-check.ts\`:

${[header, sep, ...mdRows].join("\n")}

## Non-Color, Touch Target, and Multilingual Accessibility Compliance
- Every status (\`StatusBadge\`), urgency (\`UrgencyBadge\`), and capacity indicator (\`ShelterCard\` + \`ProgressBar\`) pairs a Phosphor duotone icon + concise label.
- Primary terracotta (\`#C76F4A\`) is used for non-text icons/markers/FAB; all text and labeled primary buttons use AA-passing \`primary-strong\` (\`#A8532F\`). Errors use \`alert\` (\`#B5523B\`) with \`tint-alert\` and a \`warning-circle\` icon.
- Interactive elements (\`ButtonPrimary\`, \`ButtonSecondary\`, \`ButtonText\`, \`ChipStrip\`, \`Stepper\`, \`Checkbox\`, \`TabBar\`, \`LanguageToggle\`) maintain >= 48 dp touch targets (\`IconButton\` 44 px visual with \`hitSlop >= 4\` -> >= 48 dp target).
- Readable text is >= 12 px (interactive chips >= 11 px; 10 px eyebrows are decorative only). Hindi uses Noto Serif Devanagari and Noto Sans Devanagari with \`letterSpacing: 0\`, \`italic: false\`, and \`lineHeight >= fontSize * 1.55\`.
- Bottom sheet focus moves safely to the sheet title via \`focusForScreenReader\`.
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
