import { useState, type ReactElement } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { MapLegend } from "@/components/domain/MapLegend";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ToggleStrip } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { PickupPinMarker, ShelterMapMarker, TeamMapMarker } from "@/features/map/MapMarkers";
import { RouteLine } from "@/features/map/RouteLine";
import { WinterMap } from "@/features/map/WinterMap";
import { DEMO_ROUTE_POLYLINES } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { useScreenCaptureGuard } from "./useScreenCaptureGuard";
import { useSimulatedVehicle } from "./useSimulatedVehicle";
import { useEffectiveSession } from "@/auth/RoleGate";
import { usePrivatePickup } from "@/query/privatePickup";

export function ResponderMapScreen(): ReactElement {
  useScreenCaptureGuard();
  const { isMockMode } = useEffectiveSession();

  const [sharing, setSharing] = useState(false);
  const [consentModalOpen, setConsentModalOpen] = useState(false);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
    gcTime: 30_000,
  });

  const active = (assignmentsQuery.data ?? [])[0] ?? null;

  const pickupQuery = usePrivatePickup(
    active?.requestId ?? null,
    active?.version ?? 0,
    active?.status === "RESERVED" || active?.status === "PICKED_UP",
  );
  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.all,
    queryFn: appTransport.getShelters,
  });

  const dest = active ? sheltersQuery.data?.find((s) => s.id === active.shelterId) : undefined;
  const pickup = pickupQuery.data?.preciseCoordinates;
  const destCoords = dest?.coordinates;

  const polyKey = active ? `${active.requestId}->${active.shelterId}` : "";
  const realPoly = isMockMode ? DEMO_ROUTE_POLYLINES[polyKey] : undefined;
  const routeCoords = realPoly ?? (pickup && destCoords ? [pickup, destCoords] : []);
  const simPosition = useSimulatedVehicle(routeCoords, isMockMode && !sharing && Boolean(active));

  if (!active) {
    return (
      <View style={styles.emptyPad}>
        <EmptyState
          title="NO ACTIVE ROUTE"
          body="Your route will appear here once a coordinator assigns an approved pickup."
        />
      </View>
    );
  }
  if (!pickup || !destCoords) {
    return (
      <View style={styles.emptyPad}>
        <EmptyState
          title="PICKUP LOCATION UNAVAILABLE"
          body="Location consent may have expired or this assignment may need review. Refresh your tasks."
        />
      </View>
    );
  }

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        {dest?.status === "CLOSED" ? (
          <NoticeBanner
            variant="stale"
            message="DESTINATION SHELTER CLOSED · WAIT FOR COORDINATOR INSTRUCTION"
          />
        ) : null}

        <View style={styles.sharingBar}>
          <NoticeBanner
            variant="info"
            message={
              !isMockMode
                ? "ESTIMATED CONNECTION · LIVE LOCATION SHARING UNAVAILABLE"
                : sharing
                  ? "SHARING FOREGROUND LOCATION WITH COORDINATORS"
                  : "SIMULATED MOVEMENT · LIVE SHARING OFF"
            }
          />
          {isMockMode ? (
            <View style={styles.togglePad}>
              <ToggleStrip
                testID={TEST_IDS.responderSharingToggle}
                value={sharing}
                onLabel="SHARING LOCATION"
                offLabel="STOPPED"
                onChange={(next) => {
                  if (next) {
                    setConsentModalOpen(true);
                  } else {
                    setSharing(false);
                  }
                }}
              />
            </View>
          ) : null}
        </View>

        <MapLegend />

        <View style={styles.mapWrap}>
          <WinterMap
            region={{
              latitude: (pickup.lat + destCoords.lat) / 2,
              longitude: (pickup.lng + destCoords.lng) / 2,
              latitudeDelta: 0.04,
              longitudeDelta: 0.04,
            }}
            showControls={false}
          >
            <PickupPinMarker coordinate={pickup} />
            <ShelterMapMarker
              id={active.shelterId}
              coordinate={destCoords}
              closed={dest?.status === "CLOSED"}
            />
            {isMockMode && simPosition ? (
              <TeamMapMarker id={active.teamId ?? "team"} coordinate={simPosition} />
            ) : null}
            <RouteLine coordinates={routeCoords} kind={realPoly ? "route" : "estimate"} />
          </WinterMap>
        </View>

        <View style={styles.footer}>
          <ButtonSecondary
            label="NAVIGATE TO DESTINATION (EXTERNAL MAPS)"
            icon="routing-2"
            onPress={() => {
              const url = `https://www.google.com/maps/dir/?api=1&destination=${destCoords.lat},${destCoords.lng}`;
              void Linking.openURL(url);
            }}
          />
        </View>

        <BottomSheet
          visible={consentModalOpen}
          title="ENABLE FOREGROUND LOCATION SHARING?"
          onClose={() => setConsentModalOpen(false)}
          confirmAction={{
            label: "START FOREGROUND SHARING",
            onConfirm: () => {
              setSharing(true);
              setConsentModalOpen(false);
            },
          }}
        >
          <Text variant="bodyMd" align="left">
            Location updates are sent only while WinterLink is open in the foreground and stop
            immediately when you background the app, sign out, or tap STOPPED.
          </Text>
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
  emptyPad: {
    flex: 1,
    padding: space.md,
    backgroundColor: color.surface,
  },
  sharingBar: {
    backgroundColor: color.surfaceAlt,
  },
  togglePad: {
    padding: space.sm,
  },
  mapWrap: {
    flex: 1,
  },
  footer: {
    padding: space.md,
    borderTopWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
});
