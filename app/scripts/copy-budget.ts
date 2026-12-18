import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

export interface BudgetViolation {
  locale: string;
  key: string;
  words: number;
  limit: number;
  value: string;
}

const PREFIX_LIMITS: Record<string, number> = {
  "btn.": 3,
  "label.": 3,
  "role.": 3,
  "title.": 5,
  "msg.": 12,
  "hint.": 12,
  "legal.": 40,
};

export function countWords(text: string): number {
  const normalized = text
    .replace(/\{\{[^}]+\}\}/g, " _ ")
    .replace(/[·—–/|,.:;!?()[\]"'“”‘’]/g, " ")
    .trim();
  if (!normalized) return 0;
  return normalized.split(/\s+/).filter(Boolean).length;
}

export function extractLocaleStrings(filePath: string): Record<string, string> {
  const sourceText = fs.readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true);
  const result: Record<string, string> = {};

  function visit(node: ts.Node): void {
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isStringLiteral(node.name) || ts.isIdentifier(node.name))
    ) {
      const key = node.name.text;
      if (
        ts.isStringLiteral(node.initializer) ||
        ts.isNoSubstitutionTemplateLiteral(node.initializer)
      ) {
        result[key] = node.initializer.text;
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return result;
}

export function checkLocaleBudget(
  locale: string,
  entries: Record<string, string>,
): BudgetViolation[] {
  const violations: BudgetViolation[] = [];
  for (const [key, value] of Object.entries(entries)) {
    const prefix = Object.keys(PREFIX_LIMITS).find((p) => key.startsWith(p));
    if (!prefix) {
      violations.push({
        locale,
        key,
        words: countWords(value),
        limit: 0,
        value: `Invalid prefix (expected one of ${Object.keys(PREFIX_LIMITS).join(", ")}): ${value}`,
      });
      continue;
    }
    const limit = PREFIX_LIMITS[prefix]!;
    const words = countWords(value);
    if (words > limit) {
      violations.push({ locale, key, words, limit, value });
    }
  }
  return violations;
}

function main() {
  const appRoot = path.resolve(import.meta.dirname, "..");
  const localesDir = path.join(appRoot, "src", "i18n", "locales");
  const files = fs.readdirSync(localesDir).filter((f) => f.endsWith(".ts"));
  const allViolations: BudgetViolation[] = [];

  for (const file of files) {
    const locale = file.replace(/\.ts$/, "");
    const entries = extractLocaleStrings(path.join(localesDir, file));
    const violations = checkLocaleBudget(locale, entries);
    allViolations.push(...violations);
    console.log(
      `Checked ${locale}.ts (${Object.keys(entries).length} keys): ${violations.length} violation(s)`,
    );
  }

  if (allViolations.length > 0) {
    for (const v of allViolations) {
      console.error(
        `FAIL [${v.locale}] ${v.key}: ${v.words} words > limit ${v.limit} ("${v.value}")`,
      );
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
