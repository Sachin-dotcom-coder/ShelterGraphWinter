import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ButtonSecondary } from "@/components/ui/Button";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function SettingsDataScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reset = useAppStore((s) => s.reset);
  const [notice, setNotice] = useState("");

  return (
    <PaperBackground>
      <TopAppBar title={t("title.dataStorage")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {notice ? <NoticeBanner variant="info" message={notice} /> : null}
        <ButtonSecondary
          label={t("btn.clearCache")}
          onPress={() => {
            queryClient.clear();
            setNotice(t("msg.cacheCleared"));
          }}
        />
        <ButtonSecondary
          label={t("btn.clearSavedData")}
          onPress={() => {
            queryClient.clear();
            reset("all");
            setNotice(t("msg.dataCleared"));
          }}
        />
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.md,
  },
});
