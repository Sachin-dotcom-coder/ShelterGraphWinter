import { useMemo, useState, type ReactElement } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { CommittedAssignment, UpdateAssignmentInput } from "@/api/client";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { estimateTravelMinutes, haversineKm } from "@/lib/geo";
import { formatEta } from "@/lib/format";
import { getNextResponderAction } from "@/lib/stateMachines";
import { usePrivatePickup } from "@/query/privatePickup";
import { queryKeys } from "@/state/queryClient";
import { useApiMutation } from "@/state/useApiMutation";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { useScreenCaptureGuard } from "./useScreenCaptureGuard";

export function ResponderTasksScreen(): ReactElement {
  // J7 privacy: block screenshots while viewing privileged pickup coordinates
  useScreenCaptureGuard();

  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
    gcTime: 30_000,
  });

  usePollWhileFocused({
    enabled: true,
    intervalMs: 5000,
    errorCount: assignmentsQuery.failureCount,
    refetch: () => assignmentsQuery.refetch(),
  });

  const assignments = useMemo(() => {
    const raw = assignmentsQuery.data ?? [];
    const rank = (s: CommittedAssignment["status"]) =>
      s === "NEEDS_REVIEW" ? 0 : s === "PICKED_UP" ? 1 : s === "RESERVED" ? 2 : 3;
    return [...raw].sort((a, b) => rank(a.status) - rank(b.status));
  }, [assignmentsQuery.data]);

  const activeAssignment = assignments.find((a) => a.id === selectedId) ?? assignments[0] ?? null;

  const pickupQuery = usePrivatePickup(
    activeAssignment?.requestId ?? null,
    activeAssignment?.version ?? 0,
    activeAssignment?.status === "RESERVED" || activeAssignment?.status === "PICKED_UP",
  );

  const transitionMutation = useApiMutation({
    mutationFn: (vars: { id: string; body: UpdateAssignmentInput }, ctx) =>
      appTransport.updateAssignment(vars.id, vars.body, ctx),
    invalidateKeys: [queryKeys.assignments.mine()],
    onSuccess: () => {
      setConfirmOpen(false);
    },
  });

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.all,
    queryFn: appTransport.getShelters,
  });
  const shelters = sheltersQuery.data ?? [];
  const destShelter = activeAssignment
    ? shelters.find((s) => s.id === activeAssignment.shelterId)
    : undefined;

  const pickupCoords = pickupQuery.data?.preciseCoordinates ?? null;
  const estEta =
    pickupCoords && destShelter
      ? estimateTravelMinutes(haversineKm(pickupCoords, destShelter.coordinates))
      : null;

  const nextAction = activeAssignment
    ? getNextResponderAction(activeAssignment.status, activeAssignment.mode)
    : null;

  const queryErr = assignmentsQuery.error ? mapErrorToAppError(assignmentsQuery.error) : null;

  if (assignmentsQuery.isLoading && !assignmentsQuery.data) {
    return (
      <View style={styles.skeletonWrap}>
        <View style={styles.skeletonHero} />
        <View style={styles.skeletonBox} />
      </View>
    );
  }

  if (assignmentsQuery.isError && !assignmentsQuery.data) {
    return (
      <View style={styles.pad}>
        <ErrorState
          body={queryErr?.message ?? "Unable to load assigned tasks."}
          requestId={queryErr?.requestId}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      </View>
    );
  }

  if (!activeAssignment) {
    return (
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.pad}
        refreshControl={
          <RefreshControl
            refreshing={assignmentsQuery.isRefetching}
            onRefresh={() => void assignmentsQuery.refetch()}
          />
        }
      >
        <EmptyState
          title="NO ASSIGNMENTS"
          body="No active rescue assignments for your team right now."
        />
        <View style={styles.freshnessWrap}>
          <FreshnessCaption updatedAt={assignmentsQuery.dataUpdatedAt} prefix="LAST SYNCED" />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScreenRedGuardProvider>
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={assignmentsQuery.isRefetching}
            onRefresh={() => void assignmentsQuery.refetch()}
          />
        }
      >
        {transitionMutation.conflictError ? (
          <NoticeBanner
            variant="stale"
            message="ASSIGNMENT CHANGED — REVIEW"
            refId={transitionMutation.conflictError.requestId}
            actionLabel="REFRESH"
            onAction={() => {
              transitionMutation.clearErrors();
              void assignmentsQuery.refetch();
            }}
          />
        ) : null}

        {activeAssignment.status === "NEEDS_REVIEW" ? (
          <NoticeBanner
            variant="stale"
            message="SHELTER OR ASSIGNMENT FLAGGED FOR REVIEW · CONTACT COORDINATOR"
          />
        ) : null}

        <HeroNumeral
          testID={TEST_IDS.responderHeroGroup}
          value={String(activeAssignment.groupSize).padStart(2, "0")}
          kicker="PICK UP · GROUP OF"
          caption={`ASSIGNMENT ${activeAssignment.id.toUpperCase()} · V${activeAssignment.version}`}
          accessibilityLabel={`Pick up group of ${activeAssignment.groupSize}`}
        />

        <View style={styles.section}>
          <DataGrid
            items={[
              {
                label: "PICKUP (ASSIGNED ONLY)",
                value: pickupCoords
                  ? `${pickupCoords.lat.toFixed(5)}, ${pickupCoords.lng.toFixed(5)}`
                  : "COARSE / PROTECTED",
                mono: true,
              },
              {
                label: "DESTINATION",
                value: destShelter?.name.toUpperCase() ?? activeAssignment.shelterId.toUpperCase(),
              },
              {
                label: "EST. TRAVEL",
                value: estEta !== null ? `${formatEta(estEta)} (EST.)` : "ETA UNAVAILABLE",
                mono: true,
              },
              {
                label: "STATUS",
                value: activeAssignment.status.replace(/_/g, " "),
              },
            ]}
          />

          <View style={styles.statusRow}>
            <StatusBadge status={activeAssignment.status} />
            <FreshnessCaption
              updatedAt={assignmentsQuery.dataUpdatedAt}
              isStale={assignmentsQuery.isError}
              prefix="LAST SYNCED"
            />
          </View>

          {activeAssignment.status === "NEEDS_REVIEW" ? (
            <NoticeBanner variant="info" message="CONTACT COORDINATOR BEFORE MOVING GROUP" />
          ) : nextAction ? (
            <ButtonPrimary
              testID={TEST_IDS.responderNextActionBtn}
              label={isOnline ? nextAction.label : "OFFLINE · ACTIONS DISABLED"}
              icon={nextAction.nextStatus === "PICKED_UP" ? "bus" : "home-2"}
              disabled={!isOnline}
              onPress={() => {
                transitionMutation.clearErrors();
                setConfirmOpen(true);
              }}
            />
          ) : null}

          <ButtonSecondary
            label="OPEN ROUTE MAP"
            icon="routing-2"
            onPress={() => router.push("/responder/map")}
          />

          {assignments.length > 1 ? (
            <>
              <GroupHeader label={`ALL TEAM ASSIGNMENTS (${assignments.length})`} />
              {assignments.map((asg) => (
                <ListRow
                  key={asg.id}
                  leadingIcon="bus"
                  title={`${asg.requestId.toUpperCase()} · GROUP OF ${asg.groupSize}`}
                  meta={asg.shelterId.toUpperCase()}
                  selected={asg.id === activeAssignment.id}
                  trailingSlot={<StatusBadge status={asg.status} />}
                  onPress={() => setSelectedId(asg.id)}
                />
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>

      <BottomSheet
        visible={confirmOpen && Boolean(nextAction)}
        title={nextAction ? `CONFIRM: ${nextAction.label}` : ""}
        onClose={() => setConfirmOpen(false)}
        confirmAction={
          nextAction
            ? {
                label: nextAction.label,
                testID: TEST_IDS.responderConfirmActionBtn,
                loading: transitionMutation.isPending,
                onConfirm: () => {
                  transitionMutation.mutate({
                    id: activeAssignment.id,
                    body: {
                      status: nextAction.nextStatus,
                      expectedVersion: activeAssignment.version,
                    },
                  });
                },
              }
            : undefined
        }
      >
        <View style={styles.sheetBody}>
          <Text variant="bodyMd" align="left">
            Confirming updates assignment {activeAssignment.id.toUpperCase()} (V
            {activeAssignment.version}) to {nextAction?.nextStatus.replace(/_/g, " ")}. This action
            is sent directly to the backend and is not marked complete until acknowledged.
          </Text>
          {transitionMutation.appError ? (
            <NoticeBanner
              variant={describeAppError(transitionMutation.appError).bannerVariant}
              message={transitionMutation.appError.message}
              refId={transitionMutation.appError.requestId}
            />
          ) : null}
        </View>
      </BottomSheet>
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingBottom: space.xl,
  },
  pad: {
    padding: space.md,
    gap: space.md,
  },
  section: {
    padding: space.md,
    gap: space.md,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  freshnessWrap: {
    alignItems: "flex-start",
  },
  sheetBody: {
    gap: space.md,
  },
  skeletonWrap: {
    padding: space.md,
    gap: space.md,
  },
  skeletonHero: {
    height: 150,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  skeletonBox: {
    height: 180,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
});
