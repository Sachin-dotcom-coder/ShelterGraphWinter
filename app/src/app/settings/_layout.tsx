import { Stack } from "expo-router";

export { RouteErrorBoundary as ErrorBoundary } from "../../components/RouteErrorBoundary";

export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "none" }} />;
}
