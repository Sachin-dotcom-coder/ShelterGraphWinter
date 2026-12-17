import { Text, View } from "react-native";
import { useCoordinatorState } from "../query/workspace";

export default function RoleLanding() {
  const query = useCoordinatorState();
  return (
    <View style={{ padding: 24 }}>
      <Text>Coordinator workspace</Text>
      {query.fetchStatus === "paused" && <Text>Offline. Showing last available data.</Text>}
      {query.isError && <Text>Workspace could not be refreshed.</Text>}
      {query.data && (
        <Text>
          {query.data.requests.length} requests · Revision {query.data.snapshotVersion}
        </Text>
      )}
    </View>
  );
}
