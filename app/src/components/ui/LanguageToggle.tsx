import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useLanguageStore } from "@/state/languageStore";
import { color, radius, space } from "@/theme/tokens";
import { Text } from "./Text";

export interface LanguageToggleProps {
  testID?: string;
}

export function LanguageToggle({ testID = "language-toggle" }: LanguageToggleProps): ReactElement {
  const { t } = useTranslation();
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const a11yLabel = t("msg.langSwitch", {
    current: lang === "en" ? "English" : "हिन्दी",
    next: lang === "en" ? "हिन्दी" : "English",
  });

  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={a11yLabel}
      style={styles.pillWrap}
    >
      <Pressable
        testID={`${testID}-en`}
        accessibilityRole="radio"
        accessibilityLabel="English"
        accessibilityState={{ selected: lang === "en" }}
        onPress={() => {
          if (lang !== "en") void setLanguage("en");
        }}
        style={[styles.segment, lang === "en" ? styles.segmentActive : undefined]}
      >
        <Text variant="label" tone={lang === "en" ? "inverse" : "default"} numberOfLines={1}>
          EN
        </Text>
      </Pressable>

      <Pressable
        testID={`${testID}-hi`}
        accessibilityRole="radio"
        accessibilityLabel="हिन्दी"
        accessibilityState={{ selected: lang === "hi" }}
        onPress={() => {
          if (lang !== "hi") void setLanguage("hi");
        }}
        style={[styles.segment, lang === "hi" ? styles.segmentActive : undefined]}
      >
        <Text variant="label" tone={lang === "hi" ? "inverse" : "default"} numberOfLines={1}>
          हिं
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pillWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.full,
    padding: 2,
    minHeight: 48,
  },
  segment: {
    minHeight: 42,
    minWidth: 42,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    backgroundColor: color.navy,
  },
});
