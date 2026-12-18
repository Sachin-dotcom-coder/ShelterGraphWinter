import { useMemo, useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { MapLegend } from "@/components/domain/MapLegend";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { RequestCoarseMarker, ShelterMapMarker, TeamMapMarker } from "@/features/map/MapMarkers";
import { RouteLine } from "@/features/map/RouteLine";
import { WinterMap } from "@/features/map/WinterMap";
import { formatLocalTime } from "@/lib/format";
import { DEMO_ROUTE_POLYLINES } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { useMapSelectionStore, type OperationalLayer } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { CoordinatorHeaderStrip } from "./CoordinatorHeaderStrip";

export function OperationalMapScreen(): ReactElement {
  const router = useRouter();
  const { workspaceId, isMockMode } = useEffectiveSession();
  const layers = useMapSelectionStore((s) => s.layers);
  const setLayers = useMapSelectionStore((s) => s.setLayers);
  const viewport = useMapSelectionStore((s) => s.viewport);
  const setViewport = useMapSelectionStore((s) => s.setViewport);
  const selectedRequestId = useMapSelectionStore((s) => s.selectedRequestId);
  const selectedShelterId = useMapSelectionStore((s) => s.selectedShelterId);
  const selectRequest = useMapSelectionStore((s) => s.selectRequest);
  const selectShelter = useMapSelectionStore((s) => s.selectShelter);
  const clearSelection = useMapSelectionStore((s) => s.clearSelection);

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(true);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  const state = stateQuery.data;
  const shelters = useMemo(() => state?.shelters ?? [], [state?.shelters]);
  const requests = useMemo(() => state?.requests ?? [], [state?.requests]);
  const teams = state?.teams ?? [];
  const committed = useMemo(() => state?.committedAssignments ?? [], [state?.committedAssignments]);

  const connectors = useMemo(() => {
    return committed
      .map((asg) => {
        const req = requests.find((r) => r.request.id === asg.requestId);
        const sh = shelters.find((s) => s.id === asg.shelterId);
        if (!req || !sh) return null;
        const polyKey = `${asg.requestId}->${asg.shelterId}`;
        const realPoly = isMockMode ? DEMO_ROUTE_POLYLINES[polyKey] : undefined;
        return {
          id: asg.id,
          coordinates: realPoly ?? [req.coarseCoordinates, sh.coordinates],
          kind: realPoly ? ("route" as const) : ("estimate" as const),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [committed, requests, shelters, isMockMode]);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? null;

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        <CoordinatorHeaderStrip state={state} />

        <View style={styles.layerControls}>
          <ChipStrip<OperationalLayer>
            mode="multi"
            scrollable
            testID={TEST_IDS.coordMapLayers}
            value={layers}
            onChange={setLayers}
            options={[
              { value: "SHELTERS", label: "SHELTERS", icon: "home-2" },
              { value: "TEAMS", label: "TEAMS", icon: "bus" },
              { value: "REQUESTS", label: "REQUESTS", icon: "map-point" },
              { value: "PLAN", label: "PLAN", icon: "routing-2" },
            ]}
          />
          {showLegend ? <MapLegend onToggle={() => setShowLegend(false)} /> : null}
        </View>

        <View style={styles.mapWrap}>
          <WinterMap
            region={viewport}
            onRegionChange={setViewport}
            onPressEmpty={() => {
              clearSelection();
              setSelectedTeamId(null);
            }}
            onToggleLegend={() => setShowLegend((v) => !v)}
          >
            {layers.includes("SHELTERS")
              ? shelters.map((sh) => (
                  <ShelterMapMarker
                    key={sh.id}
                    id={sh.id}
                    coordinate={sh.coordinates}
                    selected={selectedShelterId === sh.id}
                    closed={sh.status === "CLOSED"}
                    onPress={() => selectShelter(sh.id)}
                  />
                ))
              : null}

            {layers.includes("REQUESTS")
              ? requests.map((r) => (
                  <RequestCoarseMarker
                    key={r.request.id}
                    id={r.request.id}
                    coordinate={r.coarseCoordinates}
                    selected={selectedRequestId === r.request.id}
                    onPress={() => {
                      selectRequest(r.request.id);
                      router.push("/coordinator");
                    }}
                  />
                ))
              : null}

            {layers.includes("TEAMS")
              ? teams.map((team) => (
                  <TeamMapMarker
                    key={team.id}
                    id={team.id}
                    coordinate={team.location}
                    selected={selectedTeamId === team.id}
                    onPress={() => setSelectedTeamId(team.id)}
                  />
                ))
              : null}

            {layers.includes("PLAN")
              ? connectors.map((c) => (
                  <RouteLine key={c.id} coordinates={c.coordinates} kind={c.kind} />
                ))
              : null}
          </WinterMap>
        </View>

        <GroupHeader label={`TEAMS (${teams.length}) · READ-ONLY AVAILABILITY`} />
        <ScrollView style={styles.teamsList}>
          {teams.map((team) => {
            const activeAsg = committed.find(
              (a) => a.teamId === team.id && a.status !== "ADMITTED",
            );
            return (
              <ListRow
                key={team.id}
                leadingIcon="bus"
                title={team.id.toUpperCase()}
                meta={`${team.seats} SEATS · ${
                  activeAsg ? `ASSIGNED ${activeAsg.requestId.toUpperCase()}` : "UNASSIGNED"
                } · LOC ${formatLocalTime(state?.generatedAt)} (SIMULATED)`}
                selected={selectedTeamId === team.id}
                trailingSlot={<StatusBadge status={team.availability} />}
                onPress={() => setSelectedTeamId(team.id)}
              />
            );
          })}
        </ScrollView>

        <BottomSheet
          visible={Boolean(selectedTeam)}
          title={selectedTeam ? `TEAM ${selectedTeam.id.toUpperCase()}` : ""}
          onClose={() => setSelectedTeamId(null)}
        >
          {selectedTeam ? (
            <View style={styles.sheetBody}>
              <StatusBadge status={selectedTeam.availability} />
              <ButtonSecondary
                label="FOCUS ON MAP"
                icon="map-point"
                onPress={() => {
                  setViewport({
                    latitude: selectedTeam.location.lat,
                    longitude: selectedTeam.location.lng,
                    latitudeDelta: 0.03,
                    longitudeDelta: 0.03,
                  });
                  setSelectedTeamId(null);
                }}
              />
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
  layerControls: {
    gap: 1,
  },
  mapWrap: {
    flex: 2,
    minHeight: 240,
  },
  teamsList: {
    flex: 1,
    maxHeight: 190,
  },
  sheetBody: {
    gap: space.md,
  },
});
