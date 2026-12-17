import { Button, ScrollView, Text, View } from "react-native";
import { ApiClientError } from "../api/client";
import { useResponderAssignments } from "../query/workspace";

export default function RoleLanding() {
  const { query, mutation } = useResponderAssignments();
  const needsRefresh = mutation.error instanceof ApiClientError && mutation.error.status === 409;
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
      <Text>Responder workspace</Text>
      {query.fetchStatus === "paused" && <Text>Offline. Showing last available data.</Text>}
      {query.isError && <Text>Assignments could not be refreshed.</Text>}
      {mutation.isError && (
        <Text accessibilityRole="alert">
          {needsRefresh
            ? "The assignment changed. Review the refreshed state."
            : "Update not confirmed. Retry the same action."}
        </Text>
      )}
      {(query.data ?? []).map((assignment) => (
        <View key={assignment.id} style={{ gap: 8 }}>
          <Text>
            Shelter {assignment.shelterId} · {assignment.groupSize} people
          </Text>
          <Text>{assignment.status}</Text>
          {(assignment.status === "RESERVED" || assignment.status === "PICKED_UP") && (
            <Button
              title={assignment.status === "RESERVED" ? "Confirm pickup" : "Confirm admission"}
              disabled={mutation.isPending || query.fetchStatus === "paused"}
              onPress={() =>
                mutation.mutate({
                  assignment,
                  status: assignment.status === "RESERVED" ? "PICKED_UP" : "ADMITTED",
                })
              }
            />
          )}
        </View>
      ))}
    </ScrollView>
  );
}
