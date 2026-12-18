import { useCallback, useEffect, useState, type ReactElement } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { DataGrid } from "@/components/domain/DataGrid";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { Checkbox, TextField } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { CoarseCellPolygon } from "@/features/map/GridLayer";
import { PickupPinMarker } from "@/features/map/MapMarkers";
import { WinterMap } from "@/features/map/WinterMap";
import { formatLocalTime } from "@/lib/format";
import { coarsen, type LatLng } from "@/lib/geo";
import { getForegroundFix } from "@/location/foreground";
import { useDevScenarioStore, useRequestDraftStore } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import {
  CONSENT_BODY_REPORT,
  CONSENT_BODY_SELF,
  CONSENT_HEADLINE,
  REPORT_APPROXIMATE_NOTICE,
} from "./copy";

type GpsState =
  "locating" | "available" | "denied" | "disabled" | "timeout" | "unavailable" | "manual";

export function LocationConfirmScreen(): ReactElement {
  const router = useRouter();
  const source = useRequestDraftStore((s) => s.source);
  const setLocationAndConsent = useRequestDraftStore((s) => s.setLocationAndConsent);
  const gpsDeniedForced = useDevScenarioStore((s) => s.gpsDenied);

  const isReport = source === "COMMUNITY";

  const [gpsState, setGpsState] = useState<GpsState>("locating");
  const [pin, setPin] = useState<LatLng>({
    lat: environment.defaultRegion.latitude,
    lng: environment.defaultRegion.longitude,
  });
  const [accuracyMeters, setAccuracyMeters] = useState<number | undefined>(undefined);
  const [capturedAt, setCapturedAt] = useState<string>(() => new Date().toISOString());
  const [checkedAtMs, setCheckedAtMs] = useState<number>(() => Date.now());
  const [pinSource, setPinSource] = useState<"GPS" | "MANUAL PIN">("MANUAL PIN");
  const [consentChecked, setConsentChecked] = useState(false);
  const [manualLatitude, setManualLatitude] = useState("");
  const [manualLongitude, setManualLongitude] = useState("");
  const [manualError, setManualError] = useState("");

  const applyFix = useCallback(async () => {
    if (gpsDeniedForced) {
      setGpsState("denied");
      return;
    }
    const res = await getForegroundFix(6000);
    setCheckedAtMs(Date.now());
    if (res.status === "available") {
      setConsentChecked(false);
      const coords = isReport
        ? coarsen(res.fix.coordinates.lat, res.fix.coordinates.lng)
        : res.fix.coordinates;
      setPin({ lat: coords.lat, lng: coords.lng });
      setAccuracyMeters(res.fix.accuracyMeters);
      setCapturedAt(res.fix.capturedAt);
      setPinSource("GPS");
      setGpsState("available");
    } else {
      setGpsState(res.status);
    }
  }, [gpsDeniedForced, isReport]);

  const acquireGps = useCallback(async () => {
    setGpsState("locating");
    await applyFix();
  }, [applyFix]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      if (active) await applyFix();
    });
    return () => {
      active = false;
    };
  }, [applyFix]);

  const handlePinMove = (next: LatLng) => {
    setConsentChecked(false);
    const snapped = isReport ? coarsen(next.lat, next.lng) : next;
    const now = Date.now();
    setPin({ lat: snapped.lat, lng: snapped.lng });
    setPinSource("MANUAL PIN");
    setAccuracyMeters(undefined);
    setCapturedAt(new Date(now).toISOString());
    setCheckedAtMs(now);
    setGpsState("manual");
  };

  const snappedCell = isReport ? coarsen(pin.lat, pin.lng) : null;
  const applyManualCoordinates = () => {
    const lat = Number(manualLatitude);
    const lng = Number(manualLongitude);
    if (
      !manualLatitude.trim() ||
      !manualLongitude.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      setManualError("ENTER LATITUDE FROM -90 TO 90 AND LONGITUDE FROM -180 TO 180");
      return;
    }
    setManualError("");
    handlePinMove({ lat, lng });
  };
  const ageMinutes = Math.floor((checkedAtMs - Date.parse(capturedAt)) / 60000);
  const isStaleFix = pinSource === "GPS" && ageMinutes >= 2;
  const isLowAccuracy = pinSource === "GPS" && (accuracyMeters ?? 0) > 100;
  const hasLocation = gpsState === "available" || gpsState === "manual";

  const handleConfirm = () => {
    if (!consentChecked || !hasLocation) return;
    const nowIso = new Date().toISOString();
    const finalCaptured = Date.parse(nowIso) >= Date.parse(capturedAt) ? capturedAt : nowIso;
    setLocationAndConsent(
      {
        lat: pin.lat,
        lng: pin.lng,
        accuracyMeters,
        capturedAt: finalCaptured,
        source: pinSource,
      },
      nowIso,
    );
    router.push("/community/request");
  };

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        {isReport ? <NoticeBanner variant="info" message={REPORT_APPROXIMATE_NOTICE} /> : null}

        {gpsState === "locating" ? (
          <NoticeBanner variant="info" message="LOCATING… YOU CAN ALSO TAP MAP TO DROP PIN" />
        ) : null}

        {gpsState === "denied" ||
        gpsState === "disabled" ||
        gpsState === "timeout" ||
        gpsState === "unavailable" ? (
          <View style={styles.gpsFallback}>
            <NoticeBanner
              variant="info"
              message={
                gpsState === "denied"
                  ? "GPS PERMISSION DENIED · USE MANUAL PIN OR OPEN SETTINGS"
                  : "GPS UNAVAILABLE · DROP A PIN MANUALLY ON THE MAP"
              }
              actionLabel={gpsState === "denied" ? "SETTINGS" : "RETRY GPS"}
              onAction={() => {
                if (gpsState === "denied") {
                  void Linking.openSettings();
                } else {
                  void acquireGps();
                }
              }}
            />
            <ButtonSecondary
              testID={TEST_IDS.locationManualPinBtn}
              label="DROP A PIN MANUALLY"
              icon="map-point"
              onPress={() => handlePinMove(pin)}
            />
          </View>
        ) : null}

        <TextField
          label="MANUAL LATITUDE"
          value={manualLatitude}
          onChangeText={setManualLatitude}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          label="MANUAL LONGITUDE"
          value={manualLongitude}
          onChangeText={setManualLongitude}
          keyboardType="numbers-and-punctuation"
        />
        <ButtonSecondary label="USE ENTERED COORDINATES" onPress={applyManualCoordinates} />
        {manualError ? <NoticeBanner variant="error" message={manualError} /> : null}

        {isLowAccuracy ? (
          <NoticeBanner variant="info" message="LOW ACCURACY · MOVE PIN IF WRONG" />
        ) : null}

        {isStaleFix ? (
          <NoticeBanner
            variant="stale"
            message="GPS FIX OLDER THAN 2 MIN · REFRESH RECOMMENDED"
            actionLabel="REFRESH"
            onAction={() => void acquireGps()}
          />
        ) : null}

        <View style={styles.mapHalf}>
          <WinterMap
            region={{
              latitude: pin.lat,
              longitude: pin.lng,
              latitudeDelta: 0.025,
              longitudeDelta: 0.025,
            }}
            showControls={false}
            onPressEmpty={handlePinMove}
            onFallbackToList={() => handlePinMove(pin)}
          >
            {snappedCell ? <CoarseCellPolygon bounds={snappedCell.bounds} /> : null}
            <PickupPinMarker coordinate={pin} draggable onDragEnd={handlePinMove} />
          </WinterMap>
        </View>

        <View style={styles.section}>
          <DataGrid
            items={[
              {
                label: "ACCURACY",
                value: isReport
                  ? "COARSE CELL"
                  : accuracyMeters !== undefined
                    ? `±${Math.round(accuracyMeters)} M`
                    : "MANUAL PIN",
                mono: true,
              },
              {
                label: "CAPTURED",
                value: formatLocalTime(capturedAt),
                mono: true,
              },
              {
                label: "SOURCE",
                value: pinSource,
              },
              {
                label: "VISIBILITY",
                value: isReport ? "APPROXIMATE ONLY" : "COORDINATORS & ASSIGNED TEAM",
              },
            ]}
          />

          <View style={styles.coordReadout}>
            <Text variant="caption" tone="muted">
              SELECTED COORDINATES (TAP MAP OR DRAG PIN TO ADJUST)
            </Text>
            <Text variant="monoData">
              {pin.lat.toFixed(isReport ? 2 : 5)}, {pin.lng.toFixed(isReport ? 2 : 5)}
            </Text>
          </View>

          <View style={styles.consentBlock}>
            <Text variant="headlineMd">{CONSENT_HEADLINE}</Text>
            <Text variant="bodyMd" align="left">
              {isReport ? CONSENT_BODY_REPORT : CONSENT_BODY_SELF}
            </Text>
          </View>

          <Checkbox
            testID={TEST_IDS.locationConsentCheckbox}
            label={
              isReport
                ? "I CONFIRM THIS APPROXIMATE REPORT LOCATION"
                : "I AGREE TO SHARE MY EXACT LOCATION"
            }
            checked={consentChecked}
            onChange={setConsentChecked}
          />

          <ButtonPrimary
            testID={TEST_IDS.locationConfirmBtn}
            label="CONFIRM LOCATION"
            icon="check-square"
            disabled={!consentChecked || !hasLocation}
            onPress={handleConfirm}
          />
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
  gpsFallback: {
    gap: space.sm,
    paddingBottom: space.sm,
  },
  mapHalf: {
    height: 260,
  },
  section: {
    padding: space.md,
    gap: space.md,
  },
  coordReadout: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  consentBlock: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
});
