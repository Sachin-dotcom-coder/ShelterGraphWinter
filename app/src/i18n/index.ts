import { createInstance, type PostProcessorModule } from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import { en } from "./locales/en";
import { hi } from "./locales/hi";

export const SUPPORTED = ["en", "hi"] as const;
export type Lang = (typeof SUPPORTED)[number];

const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";

let pseudoEnabled = false;

export function setPseudoLocaleEnabled(next: boolean): void {
  pseudoEnabled = next;
}

export function isPseudoLocaleEnabled(): boolean {
  return pseudoEnabled;
}

const pseudoPostProcessor: PostProcessorModule = {
  type: "postProcessor",
  name: "pseudo",
  process(value: string): string {
    if (!pseudoEnabled || !value) return value;
    return `[!! ${value} !!]`;
  },
};

function detectDeviceLang(): Lang {
  try {
    const locales = Localization.getLocales?.() ?? [];
    return locales[0]?.languageCode === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}

export const defaultDeviceLang: Lang = detectDeviceLang();

const i18n = createInstance();

void i18n
  .use(pseudoPostProcessor)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
    },
    lng: defaultDeviceLang,
    fallbackLng: "en",
    postProcess: ["pseudo"],
    interpolation: { escapeValue: false },
    saveMissing: isDev,
    missingKeyHandler: isDev
      ? (lngs, _ns, key) => {
          console.warn(`[i18n] Missing translation key "${key}" for ${lngs.join(",")}`);
        }
      : undefined,
    parseMissingKeyHandler: isDev ? (key) => `⚠ ${key}` : undefined,
  });

export default i18n;
