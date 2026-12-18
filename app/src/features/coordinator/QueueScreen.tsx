import { useMemo, useState, type ReactElement } from "react";
import { RefreshControl, StyleSheet, View, useWindowDimensions } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import type { CoordinatorState } from "@/api/client";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { Badge, UrgencyBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { URGENCY_META, type UrgencyLevel } from "@/components/ui/statusMeta";
import { Text } from "@/components/ui/Text";
import { PickupPinMarker, RequestCoarseMarker } from "@/features/map/MapMarkers";
import { WinterMap } from "@/features/map/WinterMap";
import { formatRelative } from "@/lib/format";
import { usePrivatePickup } from "@/query/privatePickup";
import { queryKeys } from "@/state/queryClient";
import { useMapSelectionStore } from "@/state/stores";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { CoordinatorHeaderStrip, NeedsReviewStrip } from "./CoordinatorHeaderStrip";
import { useVerifyRequestMutation } from "./mutations";

type QueueTab = "PENDING" | "VERIFIED" | "NEEDS_REVIEW";
type SortOrder = "OLDEST" | "LARGEST";

export function QueueScreen(): ReactElement {
  const { workspaceId } = useEffectiveSession();
  const { isOnline } = useOnlineFocusWiring();
  const { width } = useWindowDimensions();
  const isTablet = width >= 600;

  const selectedRequestId = useMapSelectionStore((s) => s.selectedRequestId);
  const selectRequest = useMapSelectionStore((s) => s.selectRequest);

  const [tab, setTab] = useState<QueueTab>("PENDING");
  const [sortOrder, setSortOrder] = useState<SortOrder>("OLDEST");
  const [urgency, setUrgency] = useState<UrgencyLevel>("HIGH");
  const [approvedMode, setApprovedMode] = useState<"ASSISTED" | "SELF_TRAVEL">("ASSISTED");
  const [revealPickup, setRevealPickup] = useState(false);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  usePollWhileFocused({
    enabled: true,
    intervalMs: 8000,
    errorCount: stateQuery.failureCount,
    refetch: () => stateQuery.refetch(),
  });

  const verifyMutation = useVerifyRequestMutation(workspaceId);

  const state = stateQuery.data as CoordinatorState | undefined;
  const requests = useMemo(() => state?.requests ?? [], [state?.requests]);
  const needsReviewAssignments =
    state?.committedAssignments.filter((a) => a.status === "NEEDS_REVIEW") ?? [];

  const pendingList = useMemo(
    () => requests.filter((r) => r.request.status === "PENDING_VERIFICATION"),
    [requests],
  );
  const verifiedList = useMemo(
    () => requests.filter((r) => r.request.status === "VERIFIED"),
    [requests],
  );

  const activeRows = useMemo(() => {
    const base = tab === "PENDING" ? pendingList : tab === "VERIFIED" ? verifiedList : [];
    const copy = [...base];
    copy.sort((a, b) => {
      if (sortOrder === "LARGEST") {
        return b.request.groupSize - a.request.groupSize;
      }
      return Date.parse(a.request.createdAt) - Date.parse(b.request.createdAt);
    });
    return copy;
  }, [tab, pendingList, verifiedList, sortOrder]);

  const selectedEntry = requests.find((r) => r.request.id === selectedRequestId) ?? null;
  const pickupQuery = usePrivatePickup(
    selectedEntry?.request.id ?? null,
    selectedEntry?.request.version ?? 0,
    revealPickup,
  );
  const exactPickup = pickupQuery.data?.preciseCoordinates ?? null;

  const handleOpenRow = (id: string) => {
    setRevealPickup(false);
    verifyMutation.clearErrors();
    selectRequest(id);
  };

  const handleRevealExact = () => setRevealPickup(true);

  const handleVerify = () => {
    if (!selectedEntry) return;
    verifyMutation.mutate(
      {
        id: selectedEntry.request.id,
        body: {
          urgency: URGENCY_META[urgency].numeric,
          approvedMode,
          expectedVersion: selectedEntry.request.version,
        },
      },
      {
        onSuccess: () => {
          setRevealPickup(false);
          selectRequest(null);
        },
      },
    );
  };

  const errObj = stateQuery.error ? mapErrorToAppError(stateQuery.error) : null;

  const detailContent = selectedEntry ? (
    <View style={styles.sheetBody}>
      <DataGrid
        items={[
          { label: "SOURCE", value: selectedEntry.request.source },
          { label: "GROUP SIZE", value: String(selectedEntry.request.groupSize), mono: true },
          {
            label: "REQUIREMENTS",
            value:
              selectedEntry.request.requirements.length > 0
                ? selectedEntry.request.requirements.map((r) => r.toUpperCase()).join(" · ")
                : "GENERAL",
          },
          { label: "VERSION", value: `V${selectedEntry.request.version}`, mono: true },
        ]}
      />

      {selectedEntry.possibleDuplicateIds.length > 0 ? (
        <NoticeBanner
          variant="info"
          message={`POSSIBLE DUPLICATE OF ${selectedEntry.possibleDuplicateIds.join(", ").toUpperCase()}`}
        />
      ) : null}

      <View style={styles.miniMapBox}>
        <WinterMap
          region={{
            latitude: exactPickup?.lat ?? selectedEntry.coarseCoordinates.lat,
            longitude: exactPickup?.lng ?? selectedEntry.coarseCoordinates.lng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          showControls={false}
          attribution={
            exactPickup ? "CONSENTED PICKUP · COORDINATOR ACCESS" : "COARSE GRID CELL CENTER"
          }
        >
          {exactPickup ? (
            <PickupPinMarker coordinate={exactPickup} />
          ) : (
            <RequestCoarseMarker
              id={selectedEntry.request.id}
              coordinate={selectedEntry.coarseCoordinates}
              selected
            />
          )}
        </WinterMap>
      </View>

      {selectedEntry.request.source === "SELF" && !exactPickup ? (
        <ButtonSecondary
          testID={TEST_IDS.verifyShowExactBtn}
          label="SHOW EXACT PICKUP (COORDINATORS ONLY)"
          icon="map-point"
          onPress={() => void handleRevealExact()}
        />
      ) : null}
      {revealPickup && pickupQuery.isError ? (
        <NoticeBanner
          variant="info"
          message="EXACT PICKUP UNAVAILABLE · CONSENT MAY HAVE EXPIRED OR ACCESS CHANGED"
        />
      ) : null}

      {selectedEntry.request.status === "PENDING_VERIFICATION" ? (
        <>
          <Text variant="labelUppercase">ASSIGN URGENCY</Text>
          <ChipStrip<UrgencyLevel>
            testID={TEST_IDS.verifyUrgencyStrip}
            value={urgency}
            onChange={setUrgency}
            options={[
              { value: "LOW", label: "LOW", icon: URGENCY_META.LOW.icon },
              { value: "MEDIUM", label: "MEDIUM", icon: URGENCY_META.MEDIUM.icon },
              { value: "HIGH", label: "HIGH", icon: URGENCY_META.HIGH.icon },
              { value: "CRITICAL", label: "CRITICAL", icon: URGENCY_META.CRITICAL.icon },
            ]}
          />

          <Text variant="labelUppercase">APPROVED TRANSPORT MODE</Text>
          <ChipStrip
            value={approvedMode}
            onChange={setApprovedMode}
            options={[
              { value: "ASSISTED", label: "ASSISTED PICKUP", icon: "bus" },
              { value: "SELF_TRAVEL", label: "SELF TRAVEL", icon: "user" },
            ]}
          />

          {verifyMutation.appError ? (
            <NoticeBanner
              variant={describeAppError(verifyMutation.appError).bannerVariant}
              message={verifyMutation.appError.message}
              refId={verifyMutation.appError.requestId}
            />
          ) : null}

          <ButtonPrimary
            testID={TEST_IDS.verifyConfirmBtn}
            label={isOnline ? "VERIFY REQUEST" : "OFFLINE · CANNOT VERIFY"}
            icon="checklist-minimalistic"
            disabled={!isOnline}
            loading={verifyMutation.isPending}
            onPress={handleVerify}
          />
        </>
      ) : (
        <NoticeBanner
          variant="info"
          message={`ALREADY VERIFIED · URGENCY ${selectedEntry.request.urgency ?? "--"}`}
        />
      )}
    </View>
  ) : (
    <EmptyState
      title="SELECT A REQUEST"
      body="Tap a row in the queue to inspect coarse location, assign urgency, and verify."
    />
  );

  const queuePane = (
    <View style={styles.pane}>
      <CoordinatorHeaderStrip state={state} />
      <NeedsReviewStrip workspaceId={workspaceId} assignments={state?.committedAssignments ?? []} />

      {stateQuery.isError && !state ? (
        <View style={styles.pad}>
          <ErrorState
            body={errObj?.message ?? "Could not fetch coordinator queue."}
            requestId={errObj?.requestId}
            onRetry={() => void stateQuery.refetch()}
          />
        </View>
      ) : (
        <FlashList
          data={activeRows}
          keyExtractor={(item) => item.request.id}
          refreshControl={
            <RefreshControl
              refreshing={stateQuery.isRefetching}
              onRefresh={() => void stateQuery.refetch()}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerStack}>
              <HeroNumeral
                testID={TEST_IDS.coordQueueHero}
                value={pendingList.length}
                kicker="AWAITING VERIFICATION"
                caption={`SNAPSHOT V${state?.snapshotVersion ?? 0}`}
                accessibilityLabel={`${pendingList.length} requests awaiting verification`}
              />

              <ChipStrip<QueueTab>
                testID={TEST_IDS.coordQueueSegment}
                value={tab}
                onChange={setTab}
                options={[
                  { value: "PENDING", label: `PENDING (${pendingList.length})` },
                  { value: "VERIFIED", label: `VERIFIED (${verifiedList.length})` },
                  {
                    value: "NEEDS_REVIEW",
                    label: `REVIEW (${needsReviewAssignments.length})`,
                  },
                ]}
              />

              <View style={styles.sortBar}>
                <ChipStrip<SortOrder>
                  value={sortOrder}
                  onChange={setSortOrder}
                  options={[
                    { value: "OLDEST", label: "OLDEST FIRST", icon: "clock-circle" },
                    { value: "LARGEST", label: "LARGEST GROUP", icon: "users-group-rounded" },
                  ]}
                />
                <FreshnessCaption updatedAt={state?.generatedAt} isStale={stateQuery.isError} />
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const req = item.request;
            const dupText =
              item.possibleDuplicateIds.length > 0
                ? ` · POSSIBLE DUPLICATE OF ${item.possibleDuplicateIds[0]!.toUpperCase()}`
                : "";
            return (
              <ListRow
                testID={TEST_IDS.coordQueueRow(req.id)}
                leadingIcon={req.source === "SELF" ? "users-group-rounded" : "eye"}
                title={`GROUP OF ${req.groupSize} · ${
                  req.source === "SELF" ? "SELF REQUEST" : "COMMUNITY REPORT"
                }`}
                meta={`${item.coarseCoordinates.lat.toFixed(2)}, ${item.coarseCoordinates.lng.toFixed(2)} · ${formatRelative(req.createdAt)}${dupText}`}
                selected={selectedRequestId === req.id}
                trailingSlot={
                  <View style={styles.rowTrailing}>
                    <Badge label={req.id.toUpperCase()} />
                    {req.urgency ? <UrgencyBadge urgency={req.urgency} /> : null}
                  </View>
                }
                onPress={() => handleOpenRow(req.id)}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.pad}>
              <EmptyState
                title={tab === "NEEDS_REVIEW" ? "NO REVIEW ITEMS" : "QUEUE EMPTY"}
                body={
                  tab === "PENDING"
                    ? "All incoming outreach requests have been verified."
                    : "No items in this segment."
                }
              />
            </View>
          }
        />
      )}
    </View>
  );

  return (
    <ScreenRedGuardProvider>
      <View style={[styles.root, isTablet ? styles.tabletRow : undefined]}>
        {queuePane}
        {isTablet ? <View style={styles.detailPane}>{detailContent}</View> : null}
      </View>

      {!isTablet ? (
        <BottomSheet
          visible={Boolean(selectedEntry)}
          title={selectedEntry ? `VERIFY ${selectedEntry.request.id.toUpperCase()}` : ""}
          testID={TEST_IDS.verifySheet}
          onClose={() => {
            setRevealPickup(false);
            selectRequest(null);
          }}
        >
          {detailContent}
        </BottomSheet>
      ) : null}
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  tabletRow: {
    flexDirection: "row",
  },
  pane: {
    flex: 1,
  },
  detailPane: {
    flex: 1,
    borderLeftWidth: 1,
    borderColor: color.border,
    padding: space.md,
    backgroundColor: color.surface,
  },
  headerStack: {
    gap: space.xs,
  },
  sortBar: {
    padding: space.md,
    gap: space.xs,
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surfaceAlt,
  },
  rowTrailing: {
    alignItems: "flex-end",
    gap: space.xs,
  },
  pad: {
    padding: space.md,
  },
  sheetBody: {
    gap: space.md,
  },
  miniMapBox: {
    height: 180,
  },
});
