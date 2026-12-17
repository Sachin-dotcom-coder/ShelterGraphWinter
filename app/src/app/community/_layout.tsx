import { StyleSheet, View } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { RoleGate } from "../../auth/RoleGate";
import { TabBar, TopAppBar } from "../../components/ui/NavigationChrome";
import { NoticeBanner } from "../../components/ui/NoticeBanner";
import { COMMUNITY_DISCLAIMER } from "../../features/community/copy";
import { useOnlineFocusWiring } from "../../state/useOnlineFocus";
import { TEST_IDS } from "../../testing/ids";
import { color } from "../../theme/tokens";

const COMMUNITY_TABS = [
  { key: "index", label: "SHELTERS", icon: "home-2" as const },
  { key: "request", label: "REQUEST", icon: "hand-heart" as const },
  { key: "my-status", label: "MY STATUS", icon: "checklist-minimalistic" as const },
];

export default function CommunityLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();

  const activeKey = pathname.includes("my-status")
    ? "my-status"
    : pathname.includes("request") || pathname.includes("location")
      ? "request"
      : "index";

  return (
    <RoleGate allowedRole="COMMUNITY">
      <View style={styles.container}>
        <TopAppBar
          title="WINTERLINK"
          role="COMMUNITY"
          onBack={pathname !== "/community" ? () => router.back() : undefined}
        />
        <NoticeBanner
          testID={TEST_IDS.disclaimerBanner}
          variant="disclaimer"
          message={COMMUNITY_DISCLAIMER}
        />
        {!isOnline ? (
          <NoticeBanner
            testID={TEST_IDS.offlineBanner}
            variant="offline"
            message="OFFLINE · SHOWING SAVED PUBLIC SHELTERS"
          />
        ) : null}
        <Tabs
          screenOptions={{ headerShown: false, animation: "none" }}
          tabBar={() => (
            <TabBar
              items={COMMUNITY_TABS}
              activeKey={activeKey}
              onSelect={(key) => {
                if (key === "index") router.replace("/community");
                else if (key === "request") router.replace("/community/location");
                else router.replace("/community/my-status");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="location" />
          <Tabs.Screen name="request" />
          <Tabs.Screen name="my-status" />
          <Tabs.Screen name="shelter/[id]" />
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
