import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ALLOW_IDENTICAL = new Set(["WinterLink", "Cognito", ".env", "EN", "GPS", "API", "CP-SAT"]);

function extractLocaleStringsFromFile(filePath: string): Record<string, string> {
  const source = fs.readFileSync(filePath, "utf8");
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
  const out: Record<string, string> = {};

  function visit(node: ts.Node): void {
    if (ts.isPropertyAssignment(node)) {
      const keyNode = node.name;
      const valNode = node.initializer;
      const key = ts.isStringLiteral(keyNode)
        ? keyNode.text
        : ts.isIdentifier(keyNode)
          ? keyNode.text
          : null;
      if (key && (ts.isStringLiteral(valNode) || ts.isNoSubstitutionTemplateLiteral(valNode))) {
        out[key] = valNode.text;
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return out;
}

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.endsWith(".d.ts")
    ) {
      out.push(full);
    }
  }
  return out;
}

export function extractCalledTranslationKeys(srcRoot: string): { file: string; key: string }[] {
  const files = collectSourceFiles(srcRoot);
  const calls: { file: string; key: string }[] = [];

  for (const file of files) {
    if (file.includes(`${path.sep}i18n${path.sep}`)) continue;
    const text = fs.readFileSync(file, "utf8");
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

    function visit(node: ts.Node): void {
      if (ts.isCallExpression(node) && node.arguments.length > 0) {
        const expr = node.expression;
        const isT =
          (ts.isIdentifier(expr) && expr.text === "t") ||
          (ts.isPropertyAccessExpression(expr) && expr.name.text === "t");
        const arg0 = node.arguments[0];
        if (isT && arg0 && (ts.isStringLiteral(arg0) || ts.isNoSubstitutionTemplateLiteral(arg0))) {
          calls.push({ file, key: arg0.text });
        }
      }
      ts.forEachChild(node, visit);
    }

    visit(sf);
  }
  return calls;
}

function hasKeyOrPlural(entries: Record<string, string>, key: string): boolean {
  return key in entries || `${key}_one` in entries || `${key}_other` in entries;
}

function main(): void {
  const appRoot = path.resolve(import.meta.dirname, "..");
  const srcRoot = path.join(appRoot, "src");
  const enPath = path.join(srcRoot, "i18n", "locales", "en.ts");
  const hiPath = path.join(srcRoot, "i18n", "locales", "hi.ts");

  const en = extractLocaleStringsFromFile(enPath);
  const hi = extractLocaleStringsFromFile(hiPath);

  const errors: string[] = [];

  for (const key of Object.keys(en)) {
    if (!(key in hi)) {
      errors.push(`Missing in hi.ts: "${key}"`);
    }
  }
  for (const key of Object.keys(hi)) {
    if (!(key in en)) {
      errors.push(`Extra key in hi.ts missing from en.ts: "${key}"`);
    }
  }

  for (const [key, enVal] of Object.entries(en)) {
    const hiVal = hi[key];
    if (hiVal !== undefined && hiVal === enVal && !ALLOW_IDENTICAL.has(enVal)) {
      errors.push(`Untranslated Hindi value identical to English for "${key}": "${enVal}"`);
    }
  }

  const calls = extractCalledTranslationKeys(srcRoot);
  for (const call of calls) {
    if (!hasKeyOrPlural(en, call.key)) {
      errors.push(
        `Unknown translation key "${call.key}" called in ${path.relative(appRoot, call.file)}`,
      );
    }
  }

  console.log(
    `Checked ${Object.keys(en).length} en/${Object.keys(hi).length} hi keys and ${calls.length} t() calls: ${errors.length} error(s)`,
  );
  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`FAIL: ${err}`);
    }
    process.exit(1);
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isDirectRun) {
  main();
}
