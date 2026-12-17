import { useMemo, useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { DataGrid } from "@/components/domain/DataGrid";
import { ButtonSecondary } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { environment } from "@/config/environment";
import { ClusterMapMarker, ShelterMapMarker } from "@/features/map/MapMarkers";
import { useClusteredPoints, type ClusterablePoint } from "@/features/map/useClusteredPoints";
import { WinterMap } from "@/features/map/WinterMap";
import { color, space } from "@/theme/tokens";

function generateSeededPoints(count: number): ClusterablePoint<{ id: string }>[] {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }).map((_, idx) => ({
    id: `bench-${idx}`,
    lat: 28.56 + rand() * 0.16,
    lng: 77.14 + rand() * 0.18,
    data: { id: `bench-${idx}` },
  }));
}

export function PerfBenchScreen(): ReactElement {
  const [sampleSize, setSampleSize] = useState<100 | 500 | 1000>(500);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clusterMs, setClusterMs] = useState<number>(0);

  const points = useMemo(() => generateSeededPoints(sampleSize), [sampleSize]);
  const clustered = useClusteredPoints(points, environment.defaultRegion, 24);

  const handleBenchmarkPass = () => {
    const t0 = performance.now();
    const firstId = points[0]?.id ?? null;
    setSelectedId((prev) => (prev === firstId ? null : firstId));
    const t1 = performance.now();
    setClusterMs(Number((t1 - t0).toFixed(2)));
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Strip label="D9 MAP PERFORMANCE HARNESS" mono />

      <ChipStrip<`${100 | 500 | 1000}`>
        value={`${sampleSize}`}
        onChange={(v) => setSampleSize(Number(v) as 100 | 500 | 1000)}
        options={[
          { value: "100", label: "100 PTS" },
          { value: "500", label: "500 PTS" },
          { value: "1000", label: "1,000 PTS" },
        ]}
      />

      <DataGrid
        items={[
          { label: "SYNTHETIC POINTS", value: String(sampleSize), mono: true },
          { label: "RENDERED NODES", value: String(clustered.length), mono: true },
          { label: "SELECTION COMMIT", value: `${clusterMs} MS`, mono: true },
          { label: "CLUSTERING", value: "SUPERCLUSTER" },
        ]}
      />

      <ButtonSecondary label="MEASURE SELECTION COMMIT" onPress={handleBenchmarkPass} />

      <View style={styles.mapWrap}>
        <WinterMap region={environment.defaultRegion} showControls={false}>
          {clustered.map((item) =>
            item.kind === "cluster" ? (
              <ClusterMapMarker
                key={`c-${item.clusterId}`}
                id={`c-${item.clusterId}`}
                coordinate={{ lat: item.lat, lng: item.lng }}
                count={item.count}
              />
            ) : (
              <ShelterMapMarker
                key={item.id}
                id={item.id}
                coordinate={{ lat: item.lat, lng: item.lng }}
                selected={selectedId === item.id}
                onPress={() => setSelectedId(item.id)}
              />
            ),
          )}
        </WinterMap>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    padding: space.md,
    gap: space.md,
  },
  mapWrap: {
    height: 360,
  },
});
