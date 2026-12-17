import { useCallback, useMemo, useState, type ReactElement } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { LatLng } from "@/lib/geo";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { MapLegend } from "@/components/domain/MapLegend";
import { ShelterCard } from "@/components/domain/ShelterCard";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { HairlineGrid } from "@/components/ui/HairlineGrid";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { ClusterMapMarker, ShelterMapMarker, UserLocationOverlay } from "@/features/map/MapMarkers";
import { RouteLine } from "@/features/map/RouteLine";
import { useClusteredPoints } from "@/features/map/useClusteredPoints";
import { WinterMap } from "@/features/map/WinterMap";
import { formatDistance, formatEta, formatLocalTime } from "@/lib/format";
import { getForegroundFix } from "@/location/foreground";
import { filterAndSortShelters, type FilterKey, type SortKey } from "./shelterFilters";
import { queryKeys } from "@/state/queryClient";
import {
  useCurrentRequestStore,
  useDevScenarioStore,
  useMapSelectionStore,
  useRequestDraftStore,
} from "@/state/stores";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";

type ViewMode = "LIST" | "MAP";

export function SheltersHomeScreen(): ReactElement {
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const gpsDeniedForced = useDevScenarioStore((s) => s.gpsDenied);
  const currentRequestId = useCurrentRequestStore((s) => s.requestId);
  const setDraftSource = useRequestDraftStore((s) => s.setSource);
  const selectedShelterId = useMapSelectionStore((s) => s.selectedShelterId);
  const selectShelter = useMapSelectionStore((s) => s.selectShelter);
  const viewport = useMapSelectionStore((s) => s.viewport);
  const setViewport = useMapSelectionStore((s) => s.setViewport);

  const [viewMode, setViewMode] = useState<ViewMode>("LIST");
  const [filters, setFilters] = useState<FilterKey[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>("NEAREST");
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number>(25);
  const [showLegend, setShowLegend] = useState(true);
  const [directionsOpen, setDirectionsOpen] = useState(false);

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.list({}),
    queryFn: () => appTransport.getShelters(),
    staleTime: 30_000,
  });

  const currentReqQuery = useQuery({
    queryKey: queryKeys.requests.detail(currentRequestId ?? "none"),
    queryFn: () => appTransport.getRequest(currentRequestId!, null),
    enabled: Boolean(currentRequestId),
  });

  const handleLocate = useCallback(async () => {
    if (gpsDeniedForced) {
      setUserLocation(null);
      return;
    }
    const res = await getForegroundFix(6000);
    if (res.status === "available") {
      setUserLocation(res.fix.coordinates);
      setLocationAccuracy(res.fix.accuracyMeters ?? 25);
      setViewport({
        ...viewport,
        latitude: res.fix.coordinates.lat,
        longitude: res.fix.coordinates.lng,
      });
    }
  }, [gpsDeniedForced, setViewport, viewport]);

  const enriched = useMemo(
    () => filterAndSortShelters(sheltersQuery.data ?? [], filters, sortBy, userLocation),
    [sheltersQuery.data, filters, sortBy, userLocation],
  );

  const totalOpenBeds = useMemo(
    () =>
      enriched
        .filter((e) => e.shelter.status === "OPEN")
        .reduce((sum, e) => sum + e.shelter.availableBeds, 0),
    [enriched],
  );

  const latestUpdatedAt = enriched[0]?.shelter.updatedAt;
  const selectedEntry = enriched.find((e) => e.shelter.id === selectedShelterId) ?? null;

  const clusterPointsInput = useMemo(
    () =>
      enriched.map((e) => ({
        id: e.shelter.id,
        lat: e.shelter.coordinates.lat,
        lng: e.shelter.coordinates.lng,
        data: e,
      })),
    [enriched],
  );
  const clustered = useClusteredPoints(clusterPointsInput, viewport, 24);

  const startAssistance = (source: "SELF" | "COMMUNITY") => {
    setDraftSource(source);
    router.push("/community/location");
  };

  const isStale = sheltersQuery.isError || (!isOnline && Boolean(sheltersQuery.data));
  const appErr = sheltersQuery.error ? mapErrorToAppError(sheltersQuery.error) : null;

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        {sheltersQuery.isLoading && !sheltersQuery.data ? (
          <View style={styles.skeletonWrap}>
            <View style={styles.skeletonHero} />
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : sheltersQuery.isError && !sheltersQuery.data ? (
          <View style={styles.errorWrap}>
            <ErrorState
              title={appErr ? describeAppError(appErr).title : "UNABLE TO LOAD SHELTERS"}
              body={appErr?.message ?? "Could not fetch shelter availability."}
              requestId={appErr?.requestId}
              onRetry={() => void sheltersQuery.refetch()}
            />
          </View>
        ) : (
          <FlashList
            testID={TEST_IDS.communityShelterList}
            data={viewMode === "LIST" ? enriched : []}
            keyExtractor={(item) => item.shelter.id}
            refreshControl={
              <RefreshControl
                refreshing={sheltersQuery.isRefetching}
                onRefresh={() => void sheltersQuery.refetch()}
              />
            }
            ListHeaderComponent={
              <View style={styles.headerStack}>
                <HeroNumeral
                  testID={TEST_IDS.communityHeroBeds}
                  value={totalOpenBeds}
                  kicker="BEDS AVAILABLE NEARBY"
                  caption={`UPDATED ${formatLocalTime(latestUpdatedAt)} · NOT A RESERVATION`}
                  accessibilityLabel={`${totalOpenBeds} beds available nearby, not a reservation`}
                />

                {!selectedEntry ? (
                  <HairlineGrid columns={2}>
                    <ButtonPrimary
                      testID={TEST_IDS.communityRequestBtn}
                      label="REQUEST ASSISTANCE"
                      icon="hand-heart"
                      onPress={() => startAssistance("SELF")}
                    />
                    <ButtonSecondary
                      testID={TEST_IDS.communityReportBtn}
                      label="REPORT SOMEONE"
                      icon="eye"
                      onPress={() => startAssistance("COMMUNITY")}
                    />
                  </HairlineGrid>
                ) : null}

                {currentRequestId && currentReqQuery.data ? (
                  <View
                    testID={TEST_IDS.communityCurrentRequestCard}
                    style={styles.currentRequestCard}
                  >
                    <View style={styles.currentReqLeft}>
                      <Text variant="labelUppercaseSm" tone="muted">
                        ACTIVE REQUEST
                      </Text>
                      <StatusBadge status={currentReqQuery.data.status} />
                    </View>
                    <ButtonSecondary
                      label={`VIEW ${currentReqQuery.data.id.toUpperCase()}`}
                      fullWidth={false}
                      onPress={() => router.push("/community/my-status")}
                    />
                  </View>
                ) : null}

                <ChipStrip
                  testID={TEST_IDS.communityViewToggle}
                  value={viewMode}
                  onChange={setViewMode}
                  options={[
                    { value: "LIST", label: "LIST", icon: "list" },
                    { value: "MAP", label: "MAP", icon: "map" },
                  ]}
                />

                <View style={styles.filtersWrap}>
                  <ChipStrip
                    mode="multi"
                    testID={TEST_IDS.communityFilterStrip}
                    value={filters}
                    onChange={setFilters}
                    options={[
                      { value: "FAMILY", label: "FAMILY", icon: "users-group-rounded" },
                      { value: "ACCESSIBLE", label: "ACCESSIBLE", icon: "accessibility" },
                    ]}
                  />
                  <ChipStrip
                    testID={TEST_IDS.communitySortStrip}
                    value={sortBy}
                    onChange={setSortBy}
                    options={[
                      {
                        value: "NEAREST",
                        label: "NEAREST",
                        icon: "map-point",
                        disabled: !userLocation,
                      },
                      {
                        value: "FASTEST",
                        label: "FASTEST",
                        icon: "clock-circle",
                        disabled: !userLocation,
                      },
                    ]}
                  />
                </View>

                {!userLocation ? (
                  <NoticeBanner
                    variant="info"
                    message="ENABLE LOCATION FOR DISTANCES · SORTED BY NAME"
                    actionLabel="LOCATE"
                    onAction={() => void handleLocate()}
                  />
                ) : null}

                <View style={styles.freshnessBar}>
                  <FreshnessCaption
                    updatedAt={latestUpdatedAt}
                    isStale={isStale}
                    isCached={!isOnline && Boolean(sheltersQuery.data)}
                  />
                  <ButtonText
                    testID={TEST_IDS.communityRefreshBtn}
                    label="REFRESH"
                    icon="refresh"
                    onPress={() => void sheltersQuery.refetch()}
                  />
                </View>

                {viewMode === "MAP" ? (
                  <View style={styles.mapBlock}>
                    {showLegend ? <MapLegend onToggle={() => setShowLegend(false)} /> : null}
                    <WinterMap
                      region={viewport}
                      onRegionChange={setViewport}
                      onPressEmpty={() => selectShelter(null)}
                      onFallbackToList={() => setViewMode("LIST")}
                      onLocateMe={() => void handleLocate()}
                      onRecenter={() => setViewport(environment.defaultRegion)}
                      onToggleLegend={() => setShowLegend((v) => !v)}
                    >
                      {userLocation ? (
                        <UserLocationOverlay
                          coordinate={userLocation}
                          accuracyMeters={locationAccuracy}
                        />
                      ) : null}
                      {clustered.map((item) =>
                        item.kind === "cluster" ? (
                          <ClusterMapMarker
                            key={`cluster-${item.clusterId}`}
                            id={`cluster-${item.clusterId}`}
                            coordinate={{ lat: item.lat, lng: item.lng }}
                            count={item.count}
                            onPress={() =>
                              setViewport({
                                latitude: item.lat,
                                longitude: item.lng,
                                latitudeDelta: viewport.latitudeDelta / 2,
                                longitudeDelta: viewport.longitudeDelta / 2,
                              })
                            }
                          />
                        ) : (
                          <ShelterMapMarker
                            key={item.id}
                            id={item.id}
                            testID={TEST_IDS.shelterMarker(item.id)}
                            coordinate={{ lat: item.lat, lng: item.lng }}
                            selected={selectedShelterId === item.id}
                            closed={item.data.shelter.status === "CLOSED"}
                            onPress={() => selectShelter(item.id)}
                          />
                        ),
                      )}
                      {selectedEntry && userLocation ? (
                        <RouteLine
                          coordinates={[userLocation, selectedEntry.shelter.coordinates]}
                          kind="estimate"
                        />
                      ) : null}
                    </WinterMap>
                  </View>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.listCardWrap}>
                <ShelterCard
                  testID={TEST_IDS.shelterCard(item.shelter.id)}
                  shelter={item.shelter}
                  variant="compact"
                  distanceKm={item.distanceKm}
                  etaMin={item.etaMin}
                  routeSource={item.distanceKm !== null ? "distance_fallback" : undefined}
                  selected={selectedShelterId === item.shelter.id}
                  onPress={() => {
                    if (item.shelter.status !== "CLOSED") {
                      selectShelter(item.shelter.id);
                    }
                  }}
                />
              </View>
            )}
            ListEmptyComponent={
              viewMode === "LIST" ? (
                <View style={styles.emptyWrap}>
                  <EmptyState
                    title="NO SHELTERS OPEN NEARBY"
                    body="No shelters match your filters right now. Clear filters or call local emergency services in an immediate cold-weather emergency."
                    actionLabel={filters.length > 0 ? "CLEAR FILTERS" : undefined}
                    onAction={filters.length > 0 ? () => setFilters([]) : undefined}
                  />
                </View>
              ) : null
            }
          />
        )}

        <BottomSheet
          visible={Boolean(selectedEntry)}
          title={selectedEntry ? selectedEntry.shelter.name.toUpperCase() : ""}
          testID={TEST_IDS.shelterSheet}
          onClose={() => {
            setDirectionsOpen(false);
            selectShelter(null);
          }}
        >
          {selectedEntry ? (
            <View style={styles.sheetBody}>
              <ShelterCard
                shelter={selectedEntry.shelter}
                variant="community"
                distanceKm={selectedEntry.distanceKm}
                etaMin={selectedEntry.etaMin}
                routeSource={selectedEntry.distanceKm !== null ? "distance_fallback" : undefined}
              />

              <DataGrid
                items={[
                  {
                    label: "OPEN BEDS",
                    value: `${selectedEntry.shelter.availableBeds}`,
                    mono: true,
                  },
                  {
                    label: "STATUS",
                    value: selectedEntry.shelter.status,
                  },
                  {
                    label: "EST. DISTANCE",
                    value: formatDistance(selectedEntry.distanceKm),
                    mono: true,
                  },
                  {
                    label: "EST. TRAVEL",
                    value: formatEta(selectedEntry.etaMin),
                    mono: true,
                  },
                ]}
              />

              <Text variant="caption" tone="muted">
                AVAILABLE ≠ RESERVED · PLACEMENT IS CONFIRMED ONLY AFTER COORDINATOR APPROVAL.
              </Text>

              {directionsOpen ? (
                <View style={styles.directionsBox}>
                  <Text variant="labelUppercase">STRAIGHT-LINE ESTIMATE ONLY</Text>
                  <Text variant="bodyMd" align="left">
                    Coordinates: {selectedEntry.shelter.coordinates.lat.toFixed(4)},{" "}
                    {selectedEntry.shelter.coordinates.lng.toFixed(4)}
                  </Text>
                  <Text variant="caption" tone="muted">
                    ESTIMATE ONLY — DOES NOT GUARANTEE SAFE TRAVEL.
                  </Text>
                </View>
              ) : null}

              <View style={styles.sheetActions}>
                <ButtonSecondary
                  testID={TEST_IDS.shelterSheetDirectionsBtn}
                  label="DETAILS & DIRECTIONS"
                  icon="routing-2"
                  onPress={() => {
                    const id = selectedEntry.shelter.id;
                    selectShelter(null);
                    router.push(`/community/shelter/${id}`);
                  }}
                />
                <ButtonSecondary
                  label={directionsOpen ? "HIDE QUICK COORDS" : "QUICK ESTIMATE"}
                  icon="map-point"
                  onPress={() => setDirectionsOpen((v) => !v)}
                />
                {selectedEntry.shelter.status !== "CLOSED" ? (
                  <ButtonPrimary
                    testID={TEST_IDS.shelterSheetRequestBtn}
                    label="REQUEST ASSISTANCE"
                    icon="hand-heart"
                    onPress={() => {
                      selectShelter(null);
                      startAssistance("SELF");
                    }}
                  />
                ) : null}
              </View>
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
  headerStack: {
    gap: space.sm,
    paddingBottom: space.sm,
  },
  filtersWrap: {
    gap: space.xs,
    paddingHorizontal: space.md,
  },
  currentRequestCard: {
    marginHorizontal: space.md,
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  currentReqLeft: {
    gap: space.xs,
  },
  freshnessBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surfaceAlt,
  },
  mapBlock: {
    height: 360,
  },
  listCardWrap: {
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
  },
  emptyWrap: {
    padding: space.md,
  },
  errorWrap: {
    padding: space.md,
  },
  skeletonWrap: {
    padding: space.md,
    gap: space.md,
  },
  skeletonHero: {
    height: 160,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  skeletonCard: {
    height: 120,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  sheetBody: {
    gap: space.md,
  },
  directionsBox: {
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  sheetActions: {
    gap: space.sm,
  },
});
