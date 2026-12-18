import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { create } from "zustand";
import i18n, { defaultDeviceLang, setPseudoLocaleEnabled, type Lang } from "@/i18n";

const LANGUAGE_STORAGE_KEY = "winterlink.language";
const HYDRATE_TIMEOUT_MS = 1500;

function readWebStoredLanguage(): Lang | null {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  try {
    const saved = window.localStorage?.getItem(LANGUAGE_STORAGE_KEY);
    return saved === "hi" || saved === "en" ? saved : null;
  } catch {
    return null;
  }
}

function writeWebStoredLanguage(lang: Lang): void {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Non-fatal storage fallback
  }
}

function syncWebDocumentMeta(lang: Lang): void {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  if (document.documentElement) {
    document.documentElement.lang = lang;
  }
  const appTitle = i18n.t("title.app");
  if (appTitle && typeof document.title === "string") {
    document.title = appTitle;
  }
}

interface LanguageState {
  lang: Lang;
  pseudoLocale: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (next: Lang) => Promise<void>;
  setPseudoLocale: (enabled: boolean) => Promise<void>;
}

const initialWebLang = readWebStoredLanguage() ?? defaultDeviceLang;
if (Platform.OS === "web" && initialWebLang !== i18n.language) {
  void i18n.changeLanguage(initialWebLang);
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  lang: initialWebLang,
  pseudoLocale: false,
  hydrated: Platform.OS === "web",

  hydrate: async () => {
    if (Platform.OS === "web") {
      const resolved = readWebStoredLanguage() ?? defaultDeviceLang;
      if (i18n.language !== resolved) {
        await i18n.changeLanguage(resolved);
      }
      syncWebDocumentMeta(resolved);
      set({ lang: resolved, hydrated: true });
      return;
    }

    try {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const saved = await Promise.race<string | null>([
        AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), HYDRATE_TIMEOUT_MS);
        }),
      ]);
      if (timer) clearTimeout(timer);
      const resolved: Lang = saved === "hi" || saved === "en" ? saved : defaultDeviceLang;
      await i18n.changeLanguage(resolved);
      syncWebDocumentMeta(resolved);
      set({ lang: resolved, hydrated: true });
    } catch {
      syncWebDocumentMeta(get().lang);
      set({ hydrated: true });
    }
  },

  setLanguage: async (next: Lang) => {
    set({ lang: next });
    await i18n.changeLanguage(next);
    syncWebDocumentMeta(next);
    if (Platform.OS === "web") {
      writeWebStoredLanguage(next);
      return;
    }
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Non-fatal storage fallback
    }
  },

  setPseudoLocale: async (enabled: boolean) => {
    setPseudoLocaleEnabled(enabled);
    set({ pseudoLocale: enabled });
    await i18n.changeLanguage(get().lang);
    syncWebDocumentMeta(get().lang);
  },
}));
