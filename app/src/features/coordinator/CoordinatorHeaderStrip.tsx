import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { CommittedAssignment, CoordinatorState } from "@/api/client";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { useCoordinatorAssignmentMutation } from "./mutations";

export function CoordinatorHeaderStrip({
  state,
  unmatchedCount = 0,
}: {
  state?: CoordinatorState;
  unmatchedCount?: number;
}): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const pendingCount =
    state?.requests.filter((r) => r.request.status === "PENDING_VERIFICATION").length ?? 0;
  const needsReviewCount =
    state?.committedAssignments.filter((a) => a.status === "NEEDS_REVIEW").length ?? 0;

  return (
    <View testID={TEST_IDS.coordStatusStrip} style={styles.stripGrid}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pendingCount} ${t("label.pending")}`}
        onPress={() => router.push("/coordinator")}
        style={styles.stripCell}
      >
        <Text variant="monoData">{`${t("label.pending")} ${pendingCount}`}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${unmatchedCount} ${t("label.unmatched")}`}
        onPress={() => router.push("/coordinator/plan")}
        style={styles.stripCell}
      >
        <Text variant="monoData">{`${t("label.unmatched")} ${unmatchedCount}`}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${needsReviewCount} ${t("label.review")}`}
        onPress={() => router.push("/coordinator")}
        style={[styles.stripCell, needsReviewCount > 0 ? styles.stripCellAlert : undefined]}
      >
        <Text variant="monoData" tone={needsReviewCount > 0 ? "inverse" : "default"}>
          {`${t("label.review")} ${needsReviewCount}`}
        </Text>
      </Pressable>
    </View>
  );
}

export function NeedsReviewStrip({
  workspaceId,
  assignments,
  onReoptimize,
}: {
  workspaceId: string;
  assignments: readonly CommittedAssignment[];
  onReoptimize?: () => void;
}): ReactElement | null {
  const { t } = useTranslation();
  const [active, setActive] = useState<CommittedAssignment | null>(null);
  const [keptIds, setKeptIds] = useState<string[]>([]);
  const mutation = useCoordinatorAssignmentMutation(workspaceId);

  const flagged = assignments.filter((a) => a.status === "NEEDS_REVIEW");
  if (flagged.length === 0) return null;

  return (
    <View testID={TEST_IDS.needsReviewStrip} style={styles.reviewWrap}>
      <NoticeBanner
        variant="stale"
        message={`${t("label.statusNeedsReview")} (${flagged.length}) · ${t("msg.closureNotice")}`}
        actionLabel={onReoptimize ? t("btn.reOptimize") : undefined}
        onAction={onReoptimize}
      />
      {flagged.map((asg) => (
        <View key={asg.id} style={styles.reviewRow}>
          <View style={styles.reviewMeta}>
            <Text variant="cardTitle">
              {`${asg.requestId.toUpperCase()} → ${asg.shelterId.toUpperCase()}`}
            </Text>
            <Text variant="caption" tone="muted">
              {`${asg.teamId ?? t("label.selfTravel")}${
                keptIds.includes(asg.id) ? ` · ${t("btn.keepReview")}` : ""
              }`}
            </Text>
          </View>
          <View style={styles.reviewActions}>
            <StatusBadge status="NEEDS_REVIEW" />
            <ButtonText label={t("btn.resolve")} onPress={() => setActive(asg)} />
          </View>
        </View>
      ))}

      <BottomSheet
        visible={Boolean(active)}
        title={active ? t("title.resolveAssignment", { id: active.requestId.toUpperCase() }) : ""}
        onClose={() => setActive(null)}
        confirmAction={
          active
            ? {
                label: t("btn.releaseBeds"),
                loading: mutation.isPending,
                onConfirm: () => {
                  mutation.mutate(
                    {
                      assignmentId: active.id,
                      body: { status: "CANCELLED", expectedVersion: active.version },
                    },
                    { onSuccess: () => setActive(null) },
                  );
                },
              }
            : undefined
        }
      >
        {active ? (
          <View style={styles.sheetBody}>
            <Text variant="bodyMd" align="left">
              {t("msg.closureNotice")}
            </Text>
            <ButtonSecondary
              label={t("btn.keepReview")}
              onPress={() => {
                setKeptIds((prev) => (prev.includes(active.id) ? prev : [...prev, active.id]));
                setActive(null);
              }}
            />
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  stripGrid: {
    flexDirection: "row",
    backgroundColor: color.borderSubtle,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
    gap: 1,
  },
  stripCell: {
    flex: 1,
    minHeight: 36,
    backgroundColor: color.ice,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
  },
  stripCellAlert: {
    backgroundColor: color.navy,
  },
  reviewWrap: {
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: color.surface,
  },
  reviewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: color.surfaceAlt,
    gap: space.sm,
  },
  reviewMeta: {
    flex: 1,
    gap: 2,
  },
  reviewActions: {
    alignItems: "flex-end",
    gap: space.xs,
  },
  sheetBody: {
    gap: space.md,
  },
});
