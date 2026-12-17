import { useEffect, useState, type ReactElement } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { appTransport } from "@/api/transport";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { MapLegend } from "@/components/domain/MapLegend";
import { ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { ShelterMapMarker, UserLocationOverlay } from "@/features/map/MapMarkers";
import { RouteLine, RouteUnavailableNotice } from "@/features/map/RouteLine";
import { WinterMap } from "@/features/map/WinterMap";
import { formatDistance, formatEta, formatLocalTime } from "@/lib/format";
import { estimateTravelMinutes, haversineKm, type LatLng } from "@/lib/geo";
import { getForegroundFix } from "@/location/foreground";
import { queryKeys } from "@/state/queryClient";
import { useDevScenarioStore, useRequestDraftStore } from "@/state/stores";
import { color, space } from "@/theme/tokens";

export function ShelterDetailScreen(): ReactElement {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const shelterId = typeof params.id === "string" ? params.id : "";
  const gpsDenied = useDevScenarioStore((s) => s.gpsDenied);
  const setDraftSource = useRequestDraftStore((s) => s.setSource);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.list({}),
    queryFn: () => appTransport.getShelters(),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (gpsDenied) return;
    let active = true;
    void getForegroundFix(4000).then((res) => {
      if (active && res.status === "available") {
        setUserLocation(res.fix.coordinates);
      }
    });
    return () => {
      active = false;
    };
  }, [gpsDenied]);

  const shelter = sheltersQuery.data?.find((s) => s.id === shelterId);

  if (!shelter && !sheltersQuery.isLoading) {
    return (
      <View style={styles.pad}>
        <ErrorState
          title="SHELTER NOT FOUND"
          body="This shelter record is unavailable or no longer listed."
          onRetry={() => router.back()}
          retryLabel="GO BACK"
        />
      </View>
    );
  }

  if (!shelter) {
    return (
      <View style={styles.pad}>
        <View style={styles.skeleton} />
      </View>
    );
  }

  const distanceKm = userLocation ? haversineKm(userLocation, shelter.coordinates) : null;
  const etaMin = distanceKm !== null ? estimateTravelMinutes(distanceKm) : null;
  const isClosed = shelter.status === "CLOSED";

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.heroHeader}>
          <Text variant="headlineLg">{shelter.name.toUpperCase()}</Text>
          <View style={styles.heroMeta}>
            <StatusBadge status={shelter.status} />
            <FreshnessCaption updatedAt={shelter.updatedAt} />
          </View>
        </View>

        <DataGrid
          items={[
            { label: "OPEN BEDS", value: String(shelter.availableBeds), mono: true },
            { label: "STATUS", value: shelter.status },
            {
              label: "SUITABILITY",
              value:
                shelter.suitability.length > 0
                  ? shelter.suitability.map((s) => s.toUpperCase()).join(" · ")
                  : "GENERAL",
            },
            { label: "UPDATED", value: formatLocalTime(shelter.updatedAt), mono: true },
            {
              label: "EST. DISTANCE",
              value: distanceKm !== null ? formatDistance(distanceKm) : "ENABLE GPS",
              mono: true,
            },
            {
              label: "EST. TRAVEL",
              value: etaMin !== null ? `${formatEta(etaMin)} (EST.)` : "ETA UNAVAILABLE",
              mono: true,
            },
          ]}
        />

        <NoticeBanner
          variant="info"
          message="AVAILABLE ≠ RESERVED · BEDS ARE HELD ONLY AFTER COORDINATOR APPROVAL"
        />

        <MapLegend />

        <View style={styles.mapBox}>
          <WinterMap
            region={{
              latitude: shelter.coordinates.lat,
              longitude: shelter.coordinates.lng,
              latitudeDelta: 0.04,
              longitudeDelta: 0.04,
            }}
            showControls={false}
          >
            <ShelterMapMarker
              id={shelter.id}
              coordinate={shelter.coordinates}
              selected={!isClosed}
              closed={isClosed}
            />
            {userLocation ? <UserLocationOverlay coordinate={userLocation} /> : null}
            {userLocation ? (
              <RouteLine coordinates={[userLocation, shelter.coordinates]} kind="estimate" />
            ) : null}
          </WinterMap>
        </View>

        <View style={styles.section}>
          {userLocation ? (
            <NoticeBanner
              variant="info"
              message="STRAIGHT-LINE ESTIMATE · DOES NOT GUARANTEE SAFE TRAVEL"
            />
          ) : (
            <RouteUnavailableNotice />
          )}

          <ButtonSecondary
            label="OPEN DESTINATION IN MAPS (INFO ONLY)"
            icon="routing-2"
            onPress={() => {
              const url = `https://www.google.com/maps/dir/?api=1&destination=${shelter.coordinates.lat},${shelter.coordinates.lng}`;
              void Linking.openURL(url);
            }}
          />

          {!isClosed ? (
            <ButtonPrimary
              label="REQUEST ASSISTANCE"
              icon="hand-heart"
              onPress={() => {
                setDraftSource("SELF");
                router.push("/community/location");
              }}
            />
          ) : null}
        </View>
      </ScrollView>
    </ScreenRedGuardProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingBottom: space.xl,
  },
  pad: {
    flex: 1,
    padding: space.md,
    backgroundColor: color.surface,
  },
  skeleton: {
    height: 220,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  heroHeader: {
    padding: space.md,
    gap: space.sm,
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surfaceAlt,
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  mapBox: {
    height: 220,
  },
  section: {
    padding: space.md,
    gap: space.md,
  },
});
