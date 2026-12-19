import fs from "node:fs";
import path from "node:path";

export type YamlValue = string | number | boolean | null | YamlValue[] | YamlObject;
export type YamlObject = { [key: string]: YamlValue };

export interface ConvertedTypography {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
}

export interface BoxShadowObject {
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spreadDistance: number;
  color: string;
  inset?: boolean;
}

export interface HindiFontConfig {
  serif: string;
  sans: string;
  lineHeightMultiplier: number;
  letterSpacing: number;
  italic: boolean;
}

export interface GeneratedTokens {
  version: number;
  name: string;
  colors: Record<string, string>;
  typography: Record<string, ConvertedTypography>;
  fontsHi: HindiFontConfig;
  rounded: Record<string, number>;
  spacing: Record<string, number>;
  shadows: Record<string, BoxShadowObject[]>;
  gradients: Record<string, unknown>;
  motion: {
    fast: number;
    base: number;
    easing: string;
    reduceMotion: string;
  };
  icons: {
    set: string;
    default_variant: string;
    active_variant: string;
    default_size: number;
  };
  components: Record<string, Record<string, unknown>>;
}

export function extractFrontMatter(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match || match[1] === undefined) {
    throw new Error("Could not locate YAML front matter in design.md");
  }
  return match[1];
}

function stripInlineComment(raw: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === "#" && !inSingle && !inDouble && (i === 0 || /\s/.test(raw[i - 1]!))) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw;
}

function splitTopLevelCommas(inner: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === "(" || ch === "[" || ch === "{") depth++;
      else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
      else if (ch === "," && depth === 0) {
        parts.push(inner.slice(start, i).trim());
        start = i + 1;
      }
    }
  }
  const tail = inner.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseScalar(raw: string): YamlValue {
  const trimmed = stripInlineComment(raw).trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    return inner ? splitTopLevelCommas(inner).map((item) => parseScalar(item)) : [];
  }
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    const inner = trimmed.slice(1, -1).trim();
    const obj: YamlObject = {};
    if (inner) {
      for (const entry of splitTopLevelCommas(inner)) {
        const colonIdx = entry.indexOf(":");
        if (colonIdx === -1) throw new Error(`Invalid inline YAML object entry: ${entry}`);
        const k = entry.slice(0, colonIdx).trim();
        const v = entry.slice(colonIdx + 1).trim();
        obj[k] = parseScalar(v);
      }
    }
    return obj;
  }
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null" || trimmed === "~") return null;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
}

export function parseSimpleYaml(yamlText: string): YamlObject {
  const root: YamlObject = {};
  const stack: { indent: number; target: YamlObject }[] = [{ indent: -1, target: root }];
  const lines = yamlText.replace(/\r\n/g, "\n").split("\n");

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx]!;
    const stripped = stripInlineComment(rawLine);
    if (!stripped.trim()) {
      continue;
    }
    const indentMatch = stripped.match(/^(\s*)/);
    const indent = indentMatch?.[1]?.length ?? 0;
    const trimmed = stripped.trim();
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) {
      throw new Error(`Invalid YAML line: ${rawLine}`);
    }
    const key = trimmed.slice(0, colonIdx).trim();
    let rest = trimmed.slice(colonIdx + 1).trim();

    while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1]!.target;

    if (rest === ">" || rest === "|") {
      const folded: string[] = [];
      while (idx + 1 < lines.length) {
        const nextLine = lines[idx + 1]!;
        const nextIndent = nextLine.match(/^(\s*)/)?.[1]?.length ?? 0;
        if (nextLine.trim() && nextIndent <= indent) break;
        idx++;
        if (nextLine.trim()) folded.push(nextLine.trim());
      }
      parent[key] = folded.join(" ");
    } else if (rest === "") {
      const child: YamlObject = {};
      parent[key] = child;
      stack.push({ indent, target: child });
    } else {
      parent[key] = parseScalar(rest);
    }
  }

  return root;
}

export function stripPx(value: string | number): number {
  if (typeof value === "number") return value;
  const trimmed = value.trim();
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)px$/);
  if (!match || match[1] === undefined) {
    throw new Error(`Expected px value, received: ${value}`);
  }
  return Number(match[1]);
}

export function stripMs(value: string | number): number {
  if (typeof value === "number") return value;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)ms$/);
  if (!match || match[1] === undefined) {
    throw new Error(`Expected ms value, received: ${value}`);
  }
  return Number(match[1]);
}

export function emToPx(value: string | number, fontSizePx: number): number {
  if (typeof value === "number") return value;
  const trimmed = value.trim();
  if (trimmed.endsWith("px")) {
    return stripPx(trimmed);
  }
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)em$/);
  if (!match || match[1] === undefined) {
    throw new Error(`Expected em or px value, received: ${value}`);
  }
  return Number((Number(match[1]) * fontSizePx).toFixed(4));
}

export function lineHeightToPx(value: string | number, fontSizePx: number): number {
  if (typeof value === "string" && value.trim().endsWith("px")) {
    return stripPx(value);
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid lineHeight value: ${String(value)}`);
  }
  return Number((numeric * fontSizePx).toFixed(4));
}

export function parseCssBoxShadows(raw: string): BoxShadowObject[] {
  const layers = splitTopLevelCommas(raw);
  return layers.map((layer) => {
    const tokens = layer.match(/(?:rgba?\([^)]+\)|#[0-9a-fA-F]+|[^\s]+)/g) ?? [];
    let inset = false;
    let color = "rgba(0,0,0,0.1)";
    const nums: number[] = [];
    for (const tok of tokens) {
      if (tok === "inset") {
        inset = true;
      } else if (tok.startsWith("rgb") || tok.startsWith("#")) {
        color = tok;
      } else {
        nums.push(stripPx(tok));
      }
    }
    const shadow: BoxShadowObject = {
      offsetX: nums[0] ?? 0,
      offsetY: nums[1] ?? 0,
      blurRadius: nums[2] ?? 0,
      spreadDistance: nums[3] ?? 0,
      color,
    };
    if (inset) shadow.inset = true;
    return shadow;
  });
}

export function toCamelCase(input: string): string {
  return input.replace(/-([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
}

function getByPath(root: Record<string, unknown>, dottedPath: string): unknown {
  const parts = dottedPath.split(".");
  let current: unknown = root;
  for (const part of parts) {
    if (current && typeof current === "object") {
      const record = current as Record<string, unknown>;
      if (part in record) {
        current = record[part];
      } else if (toCamelCase(part) in record) {
        current = record[toCamelCase(part)];
      } else {
        throw new Error(`Unresolved token reference: {${dottedPath}}`);
      }
    } else {
      throw new Error(`Unresolved token reference: {${dottedPath}}`);
    }
  }
  return current;
}

export function resolveTokenValue(value: unknown, root: Record<string, unknown>): unknown {
  if (typeof value === "string") {
    const exactMatch = value.trim().match(/^\{([a-zA-Z0-9_.-]+)\}$/);
    if (exactMatch && exactMatch[1] !== undefined) {
      return getByPath(root, exactMatch[1]);
    }
    if (/^-?\d+(?:\.\d+)?px$/.test(value.trim())) {
      return stripPx(value);
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveTokenValue(item, root));
  }
  if (value && typeof value === "object") {
    const resolved: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      resolved[toCamelCase(k)] = resolveTokenValue(v, root);
    }
    return resolved;
  }
  return value;
}

export function buildTokensFromMarkdown(markdown: string): GeneratedTokens {
  const yamlText = extractFrontMatter(markdown);
  const raw = parseSimpleYaml(yamlText);

  const rawColors = (raw.colors ?? {}) as Record<string, string>;
  const colors: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawColors)) {
    colors[toCamelCase(key)] = String(val);
  }

  const rawRounded = (raw.rounded ?? {}) as Record<string, string | number>;
  const rounded: Record<string, number> = {};
  for (const [key, val] of Object.entries(rawRounded)) {
    rounded[toCamelCase(key)] = stripPx(val);
  }

  const rawSpacing = (raw.spacing ?? {}) as Record<string, string | number>;
  const spacing: Record<string, number> = {};
  for (const [key, val] of Object.entries(rawSpacing)) {
    spacing[toCamelCase(key)] = stripPx(val);
  }

  const rawShadows = (raw.shadows ?? {}) as Record<string, string>;
  const shadows: Record<string, BoxShadowObject[]> = {};
  for (const [key, val] of Object.entries(rawShadows)) {
    shadows[toCamelCase(key)] = parseCssBoxShadows(String(val));
  }

  const rawGradients = (raw.gradients ?? {}) as Record<string, YamlValue>;
  const gradients: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(rawGradients)) {
    gradients[toCamelCase(key)] = val;
  }

  const rawMotion = (raw.motion ?? {}) as Record<string, string | number>;
  const motion = {
    fast: stripMs(rawMotion.fast ?? "150ms"),
    base: stripMs(rawMotion.base ?? "220ms"),
    easing: String(rawMotion.easing ?? "ease-out"),
    reduceMotion: String(rawMotion["reduce-motion"] ?? ""),
  };

  const rawTypography = (raw.typography ?? {}) as Record<string, YamlObject>;
  const typography: Record<string, ConvertedTypography> = {};
  let fontsHi: HindiFontConfig = {
    serif: "Noto Serif Devanagari",
    sans: "Noto Sans Devanagari",
    lineHeightMultiplier: 1.55,
    letterSpacing: 0,
    italic: false,
  };

  for (const [key, spec] of Object.entries(rawTypography)) {
    const camelKey = toCamelCase(key);
    if (camelKey === "fontsHi") {
      fontsHi = {
        serif: String(spec.serif ?? fontsHi.serif),
        sans: String(spec.sans ?? fontsHi.sans),
        lineHeightMultiplier: Number(spec.lineHeightMultiplier ?? 1.55),
        letterSpacing: emToPx((spec.letterSpacing as string | number) ?? "0em", 14),
        italic: Boolean(spec.italic ?? false),
      };
      continue;
    }
    const fontSize = stripPx(spec.fontSize as string | number);
    typography[camelKey] = {
      fontFamily: String(spec.fontFamily),
      fontSize,
      fontWeight: Number(spec.fontWeight),
      lineHeight: lineHeightToPx(spec.lineHeight as string | number, fontSize),
      letterSpacing: emToPx(spec.letterSpacing as string | number, fontSize),
    };
  }

  for (const reqRadius of ["sm", "md", "lg", "xl", "full"]) {
    if (!(reqRadius in rounded)) {
      throw new Error(`Missing required rounded token '${reqRadius}' in design.md.`);
    }
  }
  if (!("cardPaddingCompact" in spacing)) {
    throw new Error("Missing spacing.card-padding-compact token in design.md.");
  }

  const rawIcons = (raw.icons ?? {}) as Record<string, string | number>;
  const icons = {
    set: String(rawIcons.set ?? "phosphor"),
    default_variant: String(rawIcons.default_variant ?? "duotone"),
    active_variant: String(rawIcons.active_variant ?? "duotone"),
    default_size: stripPx(rawIcons.default_size ?? "22px"),
  };

  const baseRoot: Record<string, unknown> = {
    colors,
    typography,
    rounded,
    spacing,
    shadows,
    gradients,
    motion,
    icons,
  };

  const rawComponents = (raw.components ?? {}) as Record<string, YamlObject>;
  const components: Record<string, Record<string, unknown>> = {};
  for (const [key, spec] of Object.entries(rawComponents)) {
    components[toCamelCase(key)] = resolveTokenValue(spec, baseRoot) as Record<string, unknown>;
  }

  return {
    version: Number(raw.version ?? 3),
    name: String(raw.name ?? "WinterLink Warm Paper Mobile"),
    colors,
    typography,
    fontsHi,
    rounded,
    spacing,
    shadows,
    gradients,
    motion,
    icons,
    components,
  };
}

export function generateTokensSource(markdown: string): string {
  const tokens = buildTokensFromMarkdown(markdown);
  const serialized = JSON.stringify(tokens, null, 2);
  return `// AUTO-GENERATED from design.md — DO NOT EDIT MANUALLY.
// Run \`make tokens\` (or \`node app/scripts/gen-tokens.ts\`) to regenerate.

export const generatedTokens = ${serialized} as const;

export type GeneratedTokens = typeof generatedTokens;
export type ColorToken = keyof typeof generatedTokens.colors;
export type TypographyToken = keyof typeof generatedTokens.typography;
export type SpacingToken = keyof typeof generatedTokens.spacing;
export type RoundedToken = keyof typeof generatedTokens.rounded;
export type ShadowToken = keyof typeof generatedTokens.shadows;
`;
}

function main() {
  const checkOnly = process.argv.includes("--check");
  const repoRoot = path.resolve(import.meta.dirname, "..", "..");
  const designPath = path.join(repoRoot, "design.md");
  const outPath = path.join(repoRoot, "app", "src", "theme", "tokens.generated.ts");

  const markdown = fs.readFileSync(designPath, "utf8");
  const nextSource = generateTokensSource(markdown);

  if (checkOnly) {
    const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
    if (current !== nextSource) {
      console.error("tokens.generated.ts is out of date with design.md. Run `make tokens`.");
      process.exit(1);
    }
    console.log("tokens.generated.ts is up to date.");
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, nextSource, "utf8");
  console.log(`Wrote ${path.relative(repoRoot, outPath)}`);
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isDirectRun) {
  main();
}
