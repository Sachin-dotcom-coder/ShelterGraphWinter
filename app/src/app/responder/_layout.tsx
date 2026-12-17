import { StyleSheet, View } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { RoleGate } from "../../auth/RoleGate";
import { TabBar, TopAppBar } from "../../components/ui/NavigationChrome";
import { NoticeBanner } from "../../components/ui/NoticeBanner";
import { useOnlineFocusWiring } from "../../state/useOnlineFocus";
import { TEST_IDS } from "../../testing/ids";
import { color } from "../../theme/tokens";

const RESPONDER_TABS = [
  { key: "index", label: "TASKS", icon: "checklist-minimalistic" as const },
  { key: "map", label: "MAP", icon: "map" as const },
  { key: "me", label: "ME", icon: "user" as const },
];

export default function ResponderLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();

  const activeKey = pathname.includes("/map") ? "map" : pathname.includes("/me") ? "me" : "index";

  return (
    <RoleGate allowedRole="RESPONDER">
      <View style={styles.container}>
        <TopAppBar title="WINTERLINK" role="RESPONDER" />
        {!isOnline ? (
          <NoticeBanner
            testID={TEST_IDS.offlineBanner}
            variant="offline"
            message="OFFLINE · ACTIONS DISABLED UNTIL RECONNECTED"
          />
        ) : null}
        <Tabs
          screenOptions={{ headerShown: false, animation: "none" }}
          tabBar={() => (
            <TabBar
              items={RESPONDER_TABS}
              activeKey={activeKey}
              onSelect={(key) => {
                if (key === "index") router.replace("/responder");
                else if (key === "map") router.replace("/responder/map");
                else router.replace("/responder/me");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="map" />
          <Tabs.Screen name="me" />
        </Tabs>
      </View>
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.surface,
  },
});
