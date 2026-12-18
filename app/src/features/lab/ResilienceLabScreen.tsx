import { useEffect, useMemo, useReducer, useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { MapLegend } from "@/components/domain/MapLegend";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { ButtonSecondary } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import {
  buildCoarseDemandGrid,
  CoarseGridOverlayCaption,
  GridLayer,
} from "@/features/map/GridLayer";
import { RequestCoarseMarker, ShelterMapMarker, TeamMapMarker } from "@/features/map/MapMarkers";
import { RouteLine } from "@/features/map/RouteLine";
import { WinterMap } from "@/features/map/WinterMap";
import type { SimulationComparisonMetrics } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { INITIAL_PLAYBACK_STATE, playbackReducer, type PlaybackSpeed } from "./playbackReducer";

type LabLayer = "SHELTERS" | "DEMAND_GRID" | "FLOWS";

interface MetricRowSpec {
  label: string;
  greedy: number;
  optimized: number;
  unit?: string;
  lowerIsBetter: boolean;
}

export function ResilienceLabScreen(): ReactElement {
  const [state, dispatch] = useReducer(playbackReducer, INITIAL_PLAYBACK_STATE);
  const [seed, setSeed] = useState(4821);
  const [layers, setLayers] = useState<LabLayer[]>(["SHELTERS", "DEMAND_GRID", "FLOWS"]);

  const runQuery = useQuery({
    queryKey: queryKeys.sim.run(`sim-${seed}`),
    queryFn: () => appTransport.createSimulationRun({ seed, scenarioId: "cold-wave-greedy-loses" }),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (runQuery.data) {
      dispatch({ type: "LOAD_RUN", run: runQuery.data });
    }
  }, [runQuery.data]);

  useEffect(() => {
    if (!state.isPlaying) return;
    const interval = Math.round(1600 / state.speed);
    const timer = setInterval(() => dispatch({ type: "STEP" }), interval);
    return () => clearInterval(timer);
  }, [state.isPlaying, state.speed]);

  const currentSnapshot = state.run?.snapshots[state.cursor] ?? null;

  const metricRows: MetricRowSpec[] = useMemo(() => {
    if (!currentSnapshot) return [];
    const g: SimulationComparisonMetrics = currentSnapshot.greedyMetrics;
    const o: SimulationComparisonMetrics = currentSnapshot.optimizedMetrics;
    return [
      {
        label: "WEIGHTED UNMATCHED",
        greedy: g.weightedUnmatchedPeople,
        optimized: o.weightedUnmatchedPeople,
        lowerIsBetter: true,
      },
      {
        label: "PEOPLE PLACED",
        greedy: g.peoplePlaced,
        optimized: o.peoplePlaced,
        lowerIsBetter: false,
      },
      {
        label: "TRAVEL",
        greedy: g.travelMinutes,
        optimized: o.travelMinutes,
        unit: " MIN",
        lowerIsBetter: true,
      },
      {
        label: "REASSIGNMENT CHURN",
        greedy: g.reassignmentChurn,
        optimized: o.reassignmentChurn,
        lowerIsBetter: true,
      },
      {
        label: "RUNTIME",
        greedy: g.runtimeMs,
        optimized: o.runtimeMs,
        unit: " MS",
        lowerIsBetter: true,
      },
      {
        label: "HARD VIOLATIONS",
        greedy: g.hardViolations,
        optimized: o.hardViolations,
        lowerIsBetter: true,
      },
    ];
  }, [currentSnapshot]);

  const demandCells = useMemo(() => {
    if (!currentSnapshot) return [];
    return buildCoarseDemandGrid(
      currentSnapshot.requests.map((r) => ({ lat: r.lat, lng: r.lng, weight: r.groupSize })),
      1000,
      1,
    );
  }, [currentSnapshot]);

  const handleBranch = async () => {
    if (!state.run || !currentSnapshot) return;
    const nextSeed = seed + 17;
    setSeed(nextSeed);
    const branched = await appTransport.createSimulationRun({
      seed: nextSeed,
      scenarioId: state.run.scenarioId,
      parentRunId: state.run.id,
      branchFromT: currentSnapshot.t,
    });
    dispatch({ type: "LOAD_RUN", run: branched });
  };

  return (
    <View style={styles.root}>
      <Strip
        testID={TEST_IDS.simulationBanner}
        mono
        label={`FIXTURE REPLAY · SIMULATION · SEED ${state.run?.seed ?? seed} · ${
          currentSnapshot?.timestampLabel ?? "T+00:00"
        }`}
      />

      {runQuery.isError ? (
        <View style={styles.pad}>
          <ErrorState
            body="Failed to load simulation run."
            onRetry={() => void runQuery.refetch()}
          />
        </View>
      ) : !state.run || !currentSnapshot ? (
        <View style={styles.pad}>
          <EmptyState
            title="NO RUN · START ONE"
            body="Loading deterministic simulation snapshots…"
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {state.lineage.length > 1 ? (
            <Text variant="monoData" tone="muted">
              {state.lineage[state.lineage.length - 1]}
            </Text>
          ) : null}

          <ChipStrip
            testID={TEST_IDS.labControls}
            scrollable
            value={state.isPlaying ? "PLAY" : "PAUSE"}
            onChange={(action) => {
              if (action === "PLAY") dispatch({ type: "PLAY" });
              else if (action === "PAUSE") dispatch({ type: "PAUSE" });
              else if (action === "STEP") dispatch({ type: "STEP" });
              else if (action === "RESET") dispatch({ type: "RESET" });
              else if (action === "BRANCH") void handleBranch();
            }}
            options={[
              { value: "PLAY", label: "PLAY", icon: "play" },
              { value: "PAUSE", label: "PAUSE", icon: "pause" },
              { value: "STEP", label: "STEP", icon: "skip-next" },
              { value: "RESET", label: "RESET", icon: "restart" },
              { value: "BRANCH", label: "BRANCH", icon: "git-branch" },
            ]}
          />

          <ChipStrip<`${PlaybackSpeed}`>
            value={`${state.speed}`}
            onChange={(val) => dispatch({ type: "SET_SPEED", speed: Number(val) as PlaybackSpeed })}
            options={[
              { value: "1", label: "1×" },
              { value: "2", label: "2×" },
              { value: "4", label: "4×" },
            ]}
          />

          <ProgressBar
            label="SCENARIO TIMELINE"
            value={state.cursor + 1}
            max={state.run.snapshots.length}
            valueLabel={`${currentSnapshot.timestampLabel} (${state.cursor + 1}/${
              state.run.snapshots.length
            })`}
          />

          <GroupHeader label="GREEDY VS OPTIMIZED (IDENTICAL SNAPSHOT)" />
          <View testID={TEST_IDS.labComparisonTable} style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text variant="labelUppercaseSm" style={styles.colMetric}>
                METRIC
              </Text>
              <Text variant="labelUppercaseSm" style={styles.colVal}>
                GREEDY
              </Text>
              <Text variant="labelUppercaseSm" style={styles.colVal}>
                OPTIMIZED
              </Text>
            </View>
            {metricRows.map((row) => {
              const tie = row.greedy === row.optimized;
              const greedyBetter =
                !tie &&
                (row.lowerIsBetter ? row.greedy < row.optimized : row.greedy > row.optimized);
              const optBetter =
                !tie &&
                (row.lowerIsBetter ? row.optimized < row.greedy : row.optimized > row.greedy);
              return (
                <View key={row.label} style={styles.tableRow}>
                  <View style={styles.colMetric}>
                    <Text variant="labelUppercaseSm">{row.label}</Text>
                  </View>
                  <View style={[styles.colVal, greedyBetter ? styles.cellWinner : undefined]}>
                    <Text variant="monoData" tone={greedyBetter ? "inverse" : "default"}>
                      {row.greedy}
                      {row.unit ?? ""}
                    </Text>
                  </View>
                  <View style={[styles.colVal, optBetter ? styles.cellWinner : undefined]}>
                    <Text variant="monoData" tone={optBetter ? "inverse" : "default"}>
                      {row.optimized}
                      {row.unit ?? ""}
                    </Text>
                  </View>
                </View>
              );
            })}
            <View style={styles.tableFooter}>
              <Text variant="monoData" tone="muted">
                SAME INPUT · SEED {state.run.seed} · {state.run.id.toUpperCase()}
              </Text>
            </View>
          </View>

          <GroupHeader label="SIMULATION MAP LAYERS" />
          <ChipStrip<LabLayer>
            mode="multi"
            value={layers}
            onChange={setLayers}
            options={[
              { value: "SHELTERS", label: "SHELTERS", icon: "home-2" },
              { value: "DEMAND_GRID", label: "COARSE GRID", icon: "layers" },
              { value: "FLOWS", label: "FLOWS", icon: "routing-2" },
            ]}
          />
          <MapLegend />
          {layers.includes("DEMAND_GRID") ? <CoarseGridOverlayCaption /> : null}
          <View style={styles.mapBox}>
            <WinterMap
              region={{
                latitude: 28.638,
                longitude: 77.217,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
              }}
              showControls={false}
              attribution="COARSE GRID · SYNTHETIC DATA ONLY"
            >
              {layers.includes("DEMAND_GRID") ? <GridLayer cells={demandCells} /> : null}
              {layers.includes("SHELTERS")
                ? currentSnapshot.shelters.map((sh) => (
                    <ShelterMapMarker
                      key={sh.id}
                      id={sh.id}
                      coordinate={{ lat: sh.lat, lng: sh.lng }}
                      closed={sh.status === "closed"}
                    />
                  ))
                : null}
              {currentSnapshot.requests.map((r) => (
                <RequestCoarseMarker key={r.id} id={r.id} coordinate={{ lat: r.lat, lng: r.lng }} />
              ))}
              {currentSnapshot.teams.map((t) => (
                <TeamMapMarker key={t.id} id={t.id} coordinate={{ lat: t.lat, lng: t.lng }} />
              ))}
              {layers.includes("FLOWS")
                ? currentSnapshot.requests.map((r) => {
                    const target = currentSnapshot.shelters.find(
                      (s) => s.id === r.assignedShelterId,
                    );
                    if (!target) return null;
                    return (
                      <RouteLine
                        key={`flow-${r.id}`}
                        coordinates={[
                          { lat: r.lat, lng: r.lng },
                          { lat: target.lat, lng: target.lng },
                        ]}
                        kind="estimate"
                      />
                    );
                  })
                : null}
            </WinterMap>
          </View>

          <GroupHeader
            label={`EVENT FEED & SNAPSHOTS (${state.run.events.length})`}
            right={
              <ButtonSecondary
                label="CLEAR SIM CACHE"
                fullWidth={false}
                onPress={() => dispatch({ type: "RESET" })}
              />
            }
          />
          {state.run.events.map((ev, idx) => (
            <ListRow
              key={ev.seq}
              testID={TEST_IDS.labEventRow(idx)}
              leadingIcon="test-tube"
              title={ev.title}
              meta={`${ev.timestampLabel} · ${ev.detail}`}
              selected={idx === state.cursor}
              onPress={() => dispatch({ type: "SEEK", cursor: idx })}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  pad: {
    padding: space.md,
  },
  content: {
    padding: space.md,
    gap: space.md,
    paddingBottom: space.xl,
  },
  table: {
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.border,
    gap: 1,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: color.surfaceMuted,
  },
  tableRow: {
    flexDirection: "row",
    backgroundColor: color.border,
    gap: 1,
  },
  colMetric: {
    flex: 2,
    backgroundColor: color.surfaceAlt,
    padding: space.sm,
    justifyContent: "center",
  },
  colVal: {
    flex: 1,
    backgroundColor: color.surfaceAlt,
    padding: space.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cellWinner: {
    backgroundColor: color.onSurface,
  },
  tableFooter: {
    backgroundColor: color.surfaceMuted,
    padding: space.sm,
  },
  mapBox: {
    height: 240,
  },
});
