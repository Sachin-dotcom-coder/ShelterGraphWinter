import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { apiClient, DEFAULT_API_URL } from "./src/api/client";
import type { Snapshot } from "./src/api/client";

export default function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [apiStatus, setApiStatus] = useState<string>("Connecting to mock API...");

  const applySnapshot = useCallback((data: Snapshot) => {
    setSnapshot(data);
    setApiStatus(
      `Snapshot v${data.snapshotVersion} · ${data.shelters.length} shelters · ${data.requests.length} requests`,
    );
  }, []);

  const handleRefresh = useCallback(async () => {
    setApiStatus("Connecting to mock API...");
    try {
      const data = await apiClient.getState();
      applySnapshot(data);
    } catch {
      setApiStatus(`Mock API offline (${DEFAULT_API_URL}) — scaffold ready`);
    }
  }, [applySnapshot]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getState()
      .then((data) => {
        if (!cancelled) {
          applySnapshot(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiStatus(`Mock API offline (${DEFAULT_API_URL}) — scaffold ready`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [applySnapshot]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>ShelterGraph</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Delhi Cold-Wave Mobile App (Scaffold)</Text>
          </View>
          <Text style={styles.statusText}>{apiStatus}</Text>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{snapshot ? snapshot.shelters.length : 0}</Text>
            <Text style={styles.metricLabel}>Shelters</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{snapshot ? snapshot.requests.length : 0}</Text>
            <Text style={styles.metricLabel}>Requests</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{snapshot ? snapshot.teams.length : 0}</Text>
            <Text style={styles.metricLabel}>Teams</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>TODO(Vishal): Coordinator &amp; Responder Mobile UI</Text>
          <Text style={styles.cardBody}>
            Wire navigation, live shelter map, greedy-vs-CP-SAT plan explainability/replay, and
            responder pickup status updates using `src/api/client.ts`.
          </Text>
          <Pressable style={styles.button} onPress={() => void handleRefresh()}>
            <Text style={styles.buttonText}>Refresh Snapshot</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#020617",
  },
  container: {
    padding: 20,
    gap: 16,
  },
  header: {
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#f8fafc",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    color: "#cbd5e1",
    fontWeight: "600",
  },
  statusText: {
    fontSize: 13,
    color: "#94a3b8",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 22,
    fontWeight: "700",
    color: "#f8fafc",
  },
  metricLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#f8fafc",
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 19,
    color: "#cbd5e1",
  },
  button: {
    alignSelf: "flex-start",
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    marginTop: 4,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
});
