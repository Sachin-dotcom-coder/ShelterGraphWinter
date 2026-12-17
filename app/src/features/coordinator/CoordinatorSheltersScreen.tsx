import { useMemo, useState, type ReactElement } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { PublicShelter, Shelter } from "@/api/client";
import { describeAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { ShelterCard } from "@/components/domain/ShelterCard";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ScreenRedGuardProvider } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { getMockSheltersDetailed } from "@/mocks/transport";
import { queryKeys } from "@/state/queryClient";
import { useMapSelectionStore } from "@/state/stores";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { CoordinatorHeaderStrip } from "./CoordinatorHeaderStrip";
import { useCloseShelterMutation } from "./mutations";

type ShelterFilter = "ALL" | "OPEN" | "CLOSED" | "NEAR_FULL";

export function CoordinatorSheltersScreen(): ReactElement {
  const router = useRouter();
  const { workspaceId, isMockMode } = useEffectiveSession();
  const { isOnline } = useOnlineFocusWiring();
  const selectShelter = useMapSelectionStore((s) => s.selectShelter);

  const [filter, setFilter] = useState<ShelterFilter>("ALL");
  const [closingTarget, setClosingTarget] = useState<(Shelter | PublicShelter) | null>(null);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  const closeMutation = useCloseShelterMutation(workspaceId);
  const state = stateQuery.data;

  const detailedMap = useMemo(() => {
    const map = new Map<string, Shelter>();
    if (isMockMode) {
      for (const s of getMockSheltersDetailed()) {
        map.set(s.id, s);
      }
    }
    return map;
  }, [isMockMode]);

  const shelters = useMemo(() => {
    const base = (state?.shelters ?? []).map((ps) => detailedMap.get(ps.id) ?? ps);
    return base
      .filter((s) => {
        const status = String(s.status).toUpperCase();
        const available =
          "capacity" in s ? Math.max(0, s.capacity - s.occupied - s.reserved) : s.availableBeds;
        const capacity = "capacity" in s ? s.capacity : Math.max(available, 1);
        if (filter === "OPEN") return status === "OPEN";
        if (filter === "CLOSED") return status === "CLOSED";
        if (filter === "NEAR_FULL")
          return status === "OPEN" && available / Math.max(capacity, 1) <= 0.25;
        return true;
      })
      .sort((a, b) => {
        const availA = "capacity" in a ? a.capacity - a.occupied - a.reserved : a.availableBeds;
        const availB = "capacity" in b ? b.capacity - b.occupied - b.reserved : b.availableBeds;
        return availB - availA;
      });
  }, [state, detailedMap, filter]);

  const affectedCommitments = useMemo(() => {
    if (!closingTarget || !state) return [];
    return state.committedAssignments.filter(
      (a) =>
        a.shelterId === closingTarget.id && (a.status === "RESERVED" || a.status === "PICKED_UP"),
    );
  }, [closingTarget, state]);

  const handleConfirmClose = () => {
    if (!closingTarget) return;
    const expectedVersion = "version" in closingTarget ? closingTarget.version : 1;
    closeMutation.mutate(
      {
        shelterId: closingTarget.id,
        body: { expectedVersion, reason: "Coordinator manual closure" },
      },
      {
        onSuccess: () => setClosingTarget(null),
      },
    );
  };

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        <CoordinatorHeaderStrip state={state} />

        <FlashList
          data={shelters}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={stateQuery.isRefetching}
              onRefresh={() => void stateQuery.refetch()}
            />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <ChipStrip<ShelterFilter>
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "ALL", label: "ALL" },
                  { value: "OPEN", label: "OPEN" },
                  { value: "NEAR_FULL", label: "NEAR FULL" },
                  { value: "CLOSED", label: "CLOSED" },
                ]}
              />
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <ShelterCard
                shelter={item}
                variant="coordinator"
                onViewOnMap={() => {
                  selectShelter(item.id);
                  router.push("/coordinator/map");
                }}
                onCloseShelter={() => {
                  closeMutation.clearErrors();
                  setClosingTarget(item);
                }}
              />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.cardWrap}>
              <EmptyState title="NO SHELTERS" body="No shelters match the active filter." />
            </View>
          }
        />

        <BottomSheet
          visible={Boolean(closingTarget)}
          title={closingTarget ? `CLOSE ${closingTarget.name.toUpperCase()}?` : ""}
          onClose={() => setClosingTarget(null)}
          confirmAction={{
            label: isOnline ? "CONFIRM CLOSURE" : "OFFLINE · CANNOT CLOSE",
            testID: TEST_IDS.shelterCloseConfirmBtn,
            disabled: !isOnline,
            loading: closeMutation.isPending,
            onConfirm: handleConfirmClose,
          }}
        >
          {closingTarget ? (
            <View style={styles.sheetBody}>
              <NoticeBanner
                variant="info"
                message="NEW RESERVATIONS STOP · EXISTING COMMITMENTS NEED REVIEW"
              />
              <Text variant="bodyMd" align="left">
                Closing this shelter prevents any future plan reservations. Existing commitments are
                never silently rerouted and will appear in NEEDS REVIEW for human coordination.
              </Text>
              <HeroNumeral
                value={affectedCommitments.length}
                kicker="AFFECTED ACTIVE COMMITMENTS"
                accessibilityLabel={`${affectedCommitments.length} affected commitments`}
              />
              {affectedCommitments.map((asg) => (
                <View key={asg.id} style={styles.affectedRow}>
                  <Text variant="monoData">
                    {asg.requestId.toUpperCase()} · {asg.status} · TEAM{" "}
                    {asg.teamId ?? "SELF TRAVEL"}
                  </Text>
                </View>
              ))}
              {closeMutation.appError ? (
                <NoticeBanner
                  variant={describeAppError(closeMutation.appError).bannerVariant}
                  message={closeMutation.appError.message}
                  refId={closeMutation.appError.requestId}
                />
              ) : null}
            </View>
          ) : null}
        </BottomSheet>
      </View>
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  header: {
    padding: space.md,
  },
  cardWrap: {
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
  },
  sheetBody: {
    gap: space.md,
  },
  affectedRow: {
    padding: space.sm,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
});
