import fs from "node:fs";
import path from "node:path";

export const SOLAR_ICON_NAMES = [
  "accessibility",
  "add",
  "alt-arrow-down",
  "alt-arrow-left",
  "alt-arrow-right",
  "alt-arrow-up",
  "bed",
  "bus",
  "check",
  "check-circle",
  "check-square",
  "checklist-minimalistic",
  "clock-circle",
  "close-circle",
  "close-square",
  "danger",
  "danger-circle",
  "danger-square",
  "danger-triangle",
  "double-alt-arrow-up",
  "eye",
  "filter",
  "flag",
  "git-branch",
  "gps",
  "hand-heart",
  "home-2",
  "hourglass",
  "info-circle",
  "layers",
  "list",
  "lock-keyhole",
  "map",
  "map-point",
  "medical-kit",
  "minus",
  "pause",
  "paw",
  "play",
  "refresh",
  "restart",
  "routing-2",
  "shield-check",
  "shield-warning",
  "skip-next",
  "sort-vertical",
  "test-tube",
  "tuning-2",
  "user",
  "users-group-rounded",
  "wi-fi-router-minimalistic",
  "women",
] as const;

export type SolarIconName = (typeof SOLAR_ICON_NAMES)[number];

interface IconifyEntry {
  body: string;
  width?: number;
  height?: number;
}

interface IconifyCollection {
  width?: number;
  height?: number;
  icons: Record<string, IconifyEntry>;
}

const TAG_TO_RN_SVG: Record<string, string> = {
  path: "Path",
  circle: "Circle",
  rect: "Rect",
  line: "Line",
  polyline: "Polyline",
  polygon: "Polygon",
  ellipse: "Ellipse",
  g: "G",
};

const ATTR_TO_JSX: Record<string, string> = {
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  "stroke-dashoffset": "strokeDashoffset",
  "stroke-miterlimit": "strokeMiterlimit",
  "stroke-opacity": "strokeOpacity",
  "fill-rule": "fillRule",
  "clip-rule": "clipRule",
  "fill-opacity": "fillOpacity",
  "clip-path": "clipPath",
};

function convertAttributes(rawAttrs: string, usedComponents: Set<string>): string {
  const attrs: string[] = [];
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const rawKey = match[1]!;
    const rawVal = match[2]!;
    const jsxKey = ATTR_TO_JSX[rawKey] ?? rawKey;
    if (rawVal === "currentColor") {
      attrs.push(`${jsxKey}={color}`);
    } else if (/^-?\d+(?:\.\d+)?$/.test(rawVal) && jsxKey !== "d") {
      attrs.push(`${jsxKey}={${rawVal}}`);
    } else {
      attrs.push(`${jsxKey}="${rawVal}"`);
    }
  }
  void usedComponents;
  return attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
}

export function svgBodyToRnSvgJsx(body: string): { jsx: string; components: string[] } {
  const used = new Set<string>(["Svg", "G"]);
  const tagRegex = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g;
  let output = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(body)) !== null) {
    output += body.slice(lastIndex, match.index);
    const isClosing = match[1] === "/";
    const rawTag = match[2]!.toLowerCase();
    const rawAttrs = match[3] ?? "";
    const isSelfClosing = match[4] === "/";
    const rnTag = TAG_TO_RN_SVG[rawTag];
    if (!rnTag) {
      throw new Error(`Unsupported SVG tag <${rawTag}> in Solar icon`);
    }
    used.add(rnTag);
    if (isClosing) {
      output += `</${rnTag}>`;
    } else {
      const jsxAttrs = convertAttributes(rawAttrs, used);
      output += `<${rnTag}${jsxAttrs}${isSelfClosing ? " /" : ""}>`;
    }
    lastIndex = tagRegex.lastIndex;
  }
  output += body.slice(lastIndex);

  return { jsx: output.trim(), components: Array.from(used).sort() };
}

function toPascalCase(name: string): string {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function buildIconComponentSource(
  name: string,
  linear: IconifyEntry,
  bold: IconifyEntry,
  defaultWidth: number,
  defaultHeight: number,
): string {
  const linearConv = svgBodyToRnSvgJsx(linear.body);
  const boldConv = svgBodyToRnSvgJsx(bold.body);
  const allComponents = Array.from(
    new Set([...linearConv.components, ...boldConv.components]),
  ).sort();
  const componentName = `Solar${toPascalCase(name)}Icon`;
  const vw = linear.width ?? defaultWidth;
  const vh = linear.height ?? defaultHeight;

  return `// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ReactElement } from "react";
import { ${allComponents.join(", ")} } from "react-native-svg";

export interface SolarIconSvgProps {
  size: number;
  color: string;
  variant: "linear" | "bold";
}

export function ${componentName}({ size, color, variant }: SolarIconSvgProps): ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 ${vw} ${vh}" fill="none">
      {variant === "bold" ? (
        <G>${boldConv.jsx}</G>
      ) : (
        <G>${linearConv.jsx}</G>
      )}
    </Svg>
  );
}
`;
}

function main() {
  const appRoot = path.resolve(import.meta.dirname, "..");
  const solarPath = path.join(appRoot, "node_modules", "@iconify-json", "solar", "icons.json");
  if (!fs.existsSync(solarPath)) {
    throw new Error(`Missing ${solarPath}. Run npm ci / npm install in app/.`);
  }

  const collection = JSON.parse(fs.readFileSync(solarPath, "utf8")) as IconifyCollection;
  const outDir = path.join(appRoot, "assets", "icons", "solar");
  fs.mkdirSync(outDir, { recursive: true });

  const defaultW = collection.width ?? 24;
  const defaultH = collection.height ?? 24;
  const imports: string[] = [];
  const entries: string[] = [];
  const svgBodyEntries: string[] = [];

  for (const name of SOLAR_ICON_NAMES) {
    const linear = collection.icons[`${name}-linear`];
    const bold = collection.icons[`${name}-bold`];
    if (!linear || !bold) {
      throw new Error(`Missing linear or bold Solar variant for "${name}"`);
    }
    const componentName = `Solar${toPascalCase(name)}Icon`;
    const fileSource = buildIconComponentSource(name, linear, bold, defaultW, defaultH);
    fs.writeFileSync(path.join(outDir, `${name}.tsx`), fileSource, "utf8");
    imports.push(`import { ${componentName} } from "./${name}";`);
    entries.push(`  "${name}": ${componentName},`);
    const vw = linear.width ?? defaultW;
    const vh = linear.height ?? defaultH;
    svgBodyEntries.push(
      `  "${name}": { viewBox: "0 0 ${vw} ${vh}", linear: ${JSON.stringify(linear.body)}, bold: ${JSON.stringify(bold.body)} },`,
    );
  }

  const svgBodiesSource = `// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { SolarIconName } from "./index";

export interface SolarSvgBodyEntry {
  viewBox: string;
  linear: string;
  bold: string;
}

export const SOLAR_SVG_BODIES: Record<SolarIconName, SolarSvgBodyEntry> = {
${svgBodyEntries.join("\n")}
};
`;
  fs.writeFileSync(path.join(outDir, "svgBodies.ts"), svgBodiesSource, "utf8");

  const indexSource = `// AUTO-GENERATED from @iconify-json/solar — DO NOT EDIT MANUALLY.
import type { ComponentType } from "react";
${imports.join("\n")}
import type { SolarIconSvgProps } from "./${SOLAR_ICON_NAMES[0]}";

export type { SolarIconSvgProps };

export const SOLAR_ICON_NAMES = [
${SOLAR_ICON_NAMES.map((n) => `  "${n}",`).join("\n")}
] as const;

export type SolarIconName = (typeof SOLAR_ICON_NAMES)[number];

export const SOLAR_ICON_REGISTRY: Record<SolarIconName, ComponentType<SolarIconSvgProps>> = {
${entries.join("\n")}
};
`;

  fs.writeFileSync(path.join(outDir, "index.ts"), indexSource, "utf8");
  console.log(
    `Generated ${SOLAR_ICON_NAMES.length} Solar icon components in app/assets/icons/solar/`,
  );
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isDirectRun) {
  main();
}
