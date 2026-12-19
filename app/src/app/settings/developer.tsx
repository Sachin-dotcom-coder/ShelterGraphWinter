import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "expo-router";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { DevPanelScreen } from "@/features/dev/DevPanelScreen";

export default function SettingsDeveloperScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <PaperBackground>
      <TopAppBar title={t("title.devPanel")} onBack={() => router.back()} />
      <DevPanelScreen />
    </PaperBackground>
  );
}
