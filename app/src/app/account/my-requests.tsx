import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppStore } from "@/state/appStore";
import { useCurrentRequestStore } from "@/state/stores";
import { space } from "@/theme/tokens";

export default function MyRequestsScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const historyIds = useAppStore((s) => s.requestHistoryIds);
  const currentId = useCurrentRequestStore((s) => s.requestId);
  const setRequestId = useCurrentRequestStore((s) => s.setRequestId);

  const ids =
    currentId && !historyIds.includes(currentId) ? [currentId, ...historyIds] : historyIds;

  return (
    <PaperBackground>
      <TopAppBar title={t("title.myRequests")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {ids.length === 0 ? (
          <EmptyState
            title={t("title.noRequestsYet")}
            body={t("msg.noRequestsYet")}
            actionLabel={t("btn.getHelp")}
            onAction={() => router.push("/community/request")}
          />
        ) : (
          ids.map((id) => (
            <ListRow
              key={id}
              leadingIcon="list-checks"
              title={id.toUpperCase()}
              onPress={() => {
                void setRequestId(id);
                router.push("/community/my-status");
              }}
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
