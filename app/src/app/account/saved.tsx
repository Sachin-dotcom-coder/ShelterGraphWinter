import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export default function SavedSheltersScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const savedIds = useAppStore((s) => s.savedShelterIds);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.savedShelters")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {savedIds.length === 0 ? (
          <EmptyState
            title={t("title.noSavedShelters")}
            body={t("msg.noSavedShelters")}
            actionLabel={t("btn.openList")}
            onAction={() => router.push("/community")}
          />
        ) : (
          savedIds.map((id) => (
            <ListRow
              key={id}
              leadingIcon="house-line"
              title={id}
              onPress={() => router.push(`/community/shelter/${id}`)}
            />
          ))
        )}
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.sm,
  },
});
