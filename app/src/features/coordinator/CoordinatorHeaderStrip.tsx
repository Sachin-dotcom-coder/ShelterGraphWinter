import { useState, type ReactElement } from "react";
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
  const router = useRouter();
  const pendingCount =
    state?.requests.filter((r) => r.request.status === "PENDING_VERIFICATION").length ?? 0;
  const needsReviewCount =
    state?.committedAssignments.filter((a) => a.status === "NEEDS_REVIEW").length ?? 0;

  return (
    <View testID={TEST_IDS.coordStatusStrip} style={styles.stripGrid}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pendingCount} pending verification`}
        onPress={() => router.push("/coordinator")}
        style={styles.stripCell}
      >
        <Text variant="monoData">PENDING {pendingCount}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${unmatchedCount} unmatched in current plan`}
        onPress={() => router.push("/coordinator/plan")}
        style={styles.stripCell}
      >
        <Text variant="monoData">UNMATCHED {unmatchedCount}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${needsReviewCount} commitments need review`}
        onPress={() => router.push("/coordinator")}
        style={[styles.stripCell, needsReviewCount > 0 ? styles.stripCellAlert : undefined]}
      >
        <Text variant="monoData" tone={needsReviewCount > 0 ? "inverse" : "default"}>
          NEEDS REVIEW {needsReviewCount}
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
  const [active, setActive] = useState<CommittedAssignment | null>(null);
  const [keptIds, setKeptIds] = useState<string[]>([]);
  const mutation = useCoordinatorAssignmentMutation(workspaceId);

  const flagged = assignments.filter((a) => a.status === "NEEDS_REVIEW");
  if (flagged.length === 0) return null;

  return (
    <View testID={TEST_IDS.needsReviewStrip} style={styles.reviewWrap}>
      <NoticeBanner
        variant="stale"
        message={`NEEDS REVIEW (${flagged.length}) · SHELTER CLOSED AFFECTING COMMITMENTS`}
        actionLabel={onReoptimize ? "RE-OPTIMIZE PENDING" : undefined}
        onAction={onReoptimize}
      />
      {flagged.map((asg) => (
        <View key={asg.id} style={styles.reviewRow}>
          <View style={styles.reviewMeta}>
            <Text variant="cardTitle">
              {asg.requestId.toUpperCase()} → {asg.shelterId.toUpperCase()}
            </Text>
            <Text variant="caption" tone="muted">
              PREVIOUS: {asg.previousStatus ?? "RESERVED"} · TEAM: {asg.teamId ?? "SELF TRAVEL"}
              {keptIds.includes(asg.id) ? " · KEPT FOR MANUAL COORDINATION" : ""}
            </Text>
          </View>
          <View style={styles.reviewActions}>
            <StatusBadge status="NEEDS_REVIEW" />
            <ButtonText label="RESOLVE" onPress={() => setActive(asg)} />
          </View>
        </View>
      ))}

      <BottomSheet
        visible={Boolean(active)}
        title={active ? `RESOLVE ${active.requestId.toUpperCase()}` : ""}
        onClose={() => setActive(null)}
        confirmAction={
          active
            ? {
                label: "CANCEL ASSIGNMENT & RELEASE BEDS",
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
              Shelter {active.shelterId.toUpperCase()} was closed while this assignment was{" "}
              {active.previousStatus ?? "RESERVED"}. People in transit are never silently rerouted.
              Cancel this unused reservation to free the request for re-planning, or keep the record
              under review while coordinating directly with responder {active.teamId ?? "team"}.
            </Text>
            <ButtonSecondary
              label="KEEP FOR MANUAL COORDINATION"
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
    backgroundColor: color.border,
    borderBottomWidth: 1,
    borderColor: color.border,
    gap: 1,
  },
  stripCell: {
    flex: 1,
    minHeight: 34,
    backgroundColor: color.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
  },
  stripCellAlert: {
    backgroundColor: color.onSurface,
  },
  reviewWrap: {
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  reviewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderColor: color.border,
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
