import { StyleSheet, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { TopAppBar } from "../../components/ui/NavigationChrome";
import { color } from "../../theme/tokens";

export default function DevLayout() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <TopAppBar title="WINTERLINK DEV" onBack={() => router.back()} />
      <Stack screenOptions={{ headerShown: false, animation: "none" }}>
        <Stack.Screen name="panel" />
        <Stack.Screen name="gallery" />
        <Stack.Screen name="perf-bench" />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.surface,
  },
});
