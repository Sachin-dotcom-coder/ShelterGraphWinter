import fs from "node:fs";
import path from "node:path";

export type YamlValue = string | number | boolean | null | YamlObject;
export type YamlObject = { [key: string]: YamlValue };

export interface ConvertedTypography {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
}

export interface GeneratedTokens {
  version: number;
  name: string;
  colors: Record<string, string>;
  typography: Record<string, ConvertedTypography>;
  rounded: Record<string, number>;
  spacing: Record<string, number>;
  icons: {
    set: string;
    default_variant: string;
    active_variant: string;
    stroke_weight: number;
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

function parseScalar(raw: string): string | number | boolean | null {
  const trimmed = raw.trim();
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

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) {
      continue;
    }
    const indentMatch = rawLine.match(/^(\s*)/);
    const indent = indentMatch?.[1]?.length ?? 0;
    const trimmed = rawLine.trim();
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) {
      throw new Error(`Invalid YAML line: ${rawLine}`);
    }
    const key = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();

    while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1]!.target;

    if (rest === "") {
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
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
  if (!match || match[1] === undefined) {
    throw new Error(`Expected px value, received: ${value}`);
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

  const rawTypography = (raw.typography ?? {}) as Record<string, YamlObject>;
  const typography: Record<string, ConvertedTypography> = {};
  for (const [key, spec] of Object.entries(rawTypography)) {
    const camelKey = toCamelCase(key);
    if (camelKey === "labelUppercaseSm") {
      throw new Error("label-uppercase-sm was removed in Design v2 (min fontSize is 12px).");
    }
    const fontSize = stripPx(spec.fontSize as string | number);
    if (fontSize < 12) {
      throw new Error(`Typography token '${key}' fontSize (${fontSize}px) is below 12px minimum.`);
    }
    typography[camelKey] = {
      fontFamily: String(spec.fontFamily),
      fontSize,
      fontWeight: Number(spec.fontWeight),
      lineHeight: lineHeightToPx(spec.lineHeight as string | number, fontSize),
      letterSpacing: emToPx(spec.letterSpacing as string | number, fontSize),
    };
  }

  for (const reqRadius of ["none", "sm", "md", "lg", "xl", "full"]) {
    if (!(reqRadius in rounded)) {
      throw new Error(`Missing required rounded token '${reqRadius}' in design.md.`);
    }
  }
  if (!("cardPaddingCompact" in spacing)) {
    throw new Error("Missing spacing.card-padding-compact token in design.md.");
  }

  const rawIcons = (raw.icons ?? {}) as Record<string, string | number>;
  const icons = {
    set: String(rawIcons.set ?? "solar"),
    default_variant: String(rawIcons.default_variant ?? "linear"),
    active_variant: String(rawIcons.active_variant ?? "bold"),
    stroke_weight: stripPx(rawIcons.stroke_weight ?? "1.5px"),
    default_size: stripPx(rawIcons.default_size ?? "24px"),
  };

  const baseRoot: Record<string, unknown> = {
    colors,
    typography,
    rounded,
    spacing,
    icons,
  };

  const rawComponents = (raw.components ?? {}) as Record<string, YamlObject>;
  const components: Record<string, Record<string, unknown>> = {};
  for (const [key, spec] of Object.entries(rawComponents)) {
    components[toCamelCase(key)] = resolveTokenValue(spec, baseRoot) as Record<string, unknown>;
  }

  return {
    version: Number(raw.version ?? 1),
    name: String(raw.name ?? "WinterLink"),
    colors,
    typography,
    rounded,
    spacing,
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
