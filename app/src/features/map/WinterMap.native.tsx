import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import MapView, {
  Circle,
  Marker,
  Polygon,
  Polyline,
  PROVIDER_GOOGLE,
  type Region,
} from "react-native-maps";
import { IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { color, radius, space } from "@/theme/tokens";
import { boundsOf, clusterMarkers } from "./geo";
import type { LatLng, MapMarkerItem, WinterMapProps } from "./WinterMap.types";
import { CELL_FILL_BY_LEVEL, iconForKind } from "./mapConfig";
import { winterMapStyle } from "./winterMapStyle";

export type { WinterMapProps };

function zoomToDelta(zoom: number): number {
  return Math.max(0.005, Math.min(20, 360 / Math.pow(2, zoom)));
}

function deltaToZoom(lngDelta: number): number {
  return Math.max(1, Math.min(18, Math.round(Math.log2(360 / Math.max(0.001, lngDelta)))));
}

function NativeMarkerPin({
  marker,
  selected,
  onPress,
}: {
  marker: MapMarkerItem;
  selected: boolean;
  onPress?: () => void;
}): ReactElement {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const bg = marker.closed
    ? color.borderStrong
    : marker.kind === "team"
      ? color.blue
      : marker.kind === "pickup"
        ? color.primary
        : color.navy;

  return (
    <Marker
      coordinate={{ latitude: marker.lat, longitude: marker.lng }}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      accessibilityLabel={marker.label ?? marker.id}
      onPress={onPress}
    >
      <View
        onLayout={() => {
          if (tracksViewChanges) setTracksViewChanges(false);
        }}
        style={[
          styles.markerBox,
          selected ? styles.markerBoxSelected : undefined,
          { backgroundColor: bg },
        ]}
      >
        <Icon
          name={iconForKind(marker)}
          variant="linear"
          size={selected ? 20 : 16}
          colorToken="onNavy"
        />
      </View>
    </Marker>
  );
}

export function WinterMap({
  center,
  zoom = 12,
  markers = [],
  lines = [],
  cells = [],
  userLocation = null,
  selectedId = null,
  draggablePin = null,
  fitToContent = false,
  showControls = true,
  attribution,
  onSelectMarker,
  onMapPress,
  onPinMoved,
  onLocateMe,
  onRecenter,
  onToggleLegend,
  onFallbackToList,
  onStatus,
  testID,
  style,
}: WinterMapProps): ReactElement {
  const { t } = useTranslation();
  const mapRef = useRef<MapView | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [regionZoom, setRegionZoom] = useState(zoom);
  const [pinTracksChanges, setPinTracksChanges] = useState(true);
  const mapReadyRef = useRef(false);
  const onStatusRef = useRef(onStatus);
  const onFallbackToListRef = useRef(onFallbackToList);
  useEffect(() => {
    onStatusRef.current = onStatus;
    onFallbackToListRef.current = onFallbackToList;
  });
  const delta = zoomToDelta(zoom);

  const initialRegion: Region = {
    latitude: center.lat,
    longitude: center.lng,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };

  useEffect(() => {
    mapReadyRef.current = false;
    onStatusRef.current?.("loading");
    const timer = setTimeout(() => {
      if (!mapReadyRef.current) {
        setMapFailed(true);
        onStatusRef.current?.("error");
        onFallbackToListRef.current?.();
      }
    }, 10_000);
    return () => clearTimeout(timer);
  }, []);

  const clustered = useMemo(
    () => clusterMarkers(markers, regionZoom, undefined, 24),
    [markers, regionZoom],
  );

  const fitPoints = useMemo<LatLng[]>(() => {
    const pts: LatLng[] = markers.map((m) => ({ lat: m.lat, lng: m.lng }));
    for (const l of lines) pts.push(...l.points);
    if (userLocation) pts.push({ lat: userLocation.lat, lng: userLocation.lng });
    if (draggablePin) pts.push(draggablePin);
    return pts;
  }, [markers, lines, userLocation, draggablePin]);

  useEffect(() => {
    if (!fitToContent || fitPoints.length < 2) return;
    const coords = fitPoints.map((pt) => ({ latitude: pt.lat, longitude: pt.lng }));
    mapRef.current?.fitToCoordinates(coords, {
      edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
      animated: false,
    });
  }, [fitToContent, fitPoints]);

  if (mapFailed) {
    return (
      <View testID={testID ?? "map-container"} style={[styles.fallbackContainer, style]}>
        <NoticeBanner
          variant="error"
          message={t("msg.mapLoadError")}
          actionLabel={onFallbackToList ? t("btn.openList") : t("btn.retry")}
          onAction={onFallbackToList ?? (() => setMapFailed(false))}
        />
        <Text variant="bodyMd" tone="muted">
          {t("msg.mapFallbackDetail")}
        </Text>
      </View>
    );
  }

  return (
    <View testID={testID ?? "map-container"} style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        customMapStyle={winterMapStyle}
        initialRegion={initialRegion}
        toolbarEnabled={false}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        onRegionChangeComplete={(r) => setRegionZoom(deltaToZoom(r.longitudeDelta))}
        onPress={(e) => {
          const coord = e.nativeEvent?.coordinate;
          if (coord) onMapPress?.({ lat: coord.latitude, lng: coord.longitude });
        }}
        onMapReady={() => {
          mapReadyRef.current = true;
          setMapFailed(false);
          onStatusRef.current?.("ready");
        }}
      >
        {cells.map((cell) => (
          <Polygon
            key={cell.id}
            coordinates={[
              { latitude: cell.sw.lat, longitude: cell.sw.lng },
              { latitude: cell.sw.lat, longitude: cell.ne.lng },
              { latitude: cell.ne.lat, longitude: cell.ne.lng },
              { latitude: cell.ne.lat, longitude: cell.sw.lng },
            ]}
            strokeWidth={0}
            fillColor={CELL_FILL_BY_LEVEL[cell.level]}
          />
        ))}

        {lines
          .filter((l) => l.points.length >= 2)
          .map((line) => (
            <Polyline
              key={line.id}
              coordinates={line.points.map((pt) => ({ latitude: pt.lat, longitude: pt.lng }))}
              strokeColor={color.navy}
              strokeWidth={3}
              lineDashPattern={line.kind === "estimate" ? [6, 4] : undefined}
            />
          ))}

        {userLocation ? (
          <>
            {userLocation.accuracyMeters && userLocation.accuracyMeters > 0 ? (
              <Circle
                center={{ latitude: userLocation.lat, longitude: userLocation.lng }}
                radius={userLocation.accuracyMeters}
                strokeColor={color.blue}
                strokeWidth={1}
                fillColor="rgba(31, 111, 235, 0.15)"
              />
            ) : null}
            <Marker
              coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={styles.userDot} />
            </Marker>
          </>
        ) : null}

        {clustered.map((item) => {
          if (item.kind === "cluster") {
            return (
              <Marker
                key={item.id}
                coordinate={{ latitude: item.lat, longitude: item.lng }}
                anchor={{ x: 0.5, y: 0.5 }}
                onPress={() => {
                  const nextDelta = zoomToDelta(item.expansionZoom);
                  mapRef.current?.animateToRegion(
                    {
                      latitude: item.lat,
                      longitude: item.lng,
                      latitudeDelta: nextDelta,
                      longitudeDelta: nextDelta,
                    },
                    0,
                  );
                }}
              >
                <View style={styles.clusterBox}>
                  <Text variant="monoData" tone="inverse">
                    {item.count}
                  </Text>
                </View>
              </Marker>
            );
          }

          return (
            <NativeMarkerPin
              key={item.marker.id}
              marker={item.marker}
              selected={selectedId === item.marker.id}
              onPress={() => onSelectMarker?.(item.marker.id)}
            />
          );
        })}

        {draggablePin ? (
          <Marker
            draggable
            coordinate={{ latitude: draggablePin.lat, longitude: draggablePin.lng }}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={pinTracksChanges}
            onDragEnd={(e) => {
              const coord = e.nativeEvent?.coordinate;
              if (coord) onPinMoved?.({ lat: coord.latitude, lng: coord.longitude });
            }}
          >
            <View
              onLayout={() => {
                if (pinTracksChanges) setPinTracksChanges(false);
              }}
              style={styles.dragPinBox}
            >
              <Icon name="map-point" variant="bold" size={20} colorToken="onNavy" />
            </View>
          </Marker>
        ) : null}
      </MapView>

      {showControls ? (
        <View style={styles.controlsColumn}>
          {onLocateMe ? (
            <IconButton icon="gps" onPress={onLocateMe} accessibilityLabel={t("label.locateMe")} />
          ) : null}
          {onRecenter ? (
            <IconButton
              icon="map-point"
              onPress={() => {
                const b = boundsOf(fitPoints);
                if (b && fitPoints.length > 1) {
                  mapRef.current?.fitToCoordinates(
                    fitPoints.map((pt) => ({ latitude: pt.lat, longitude: pt.lng })),
                    { edgePadding: { top: 48, right: 48, bottom: 48, left: 48 }, animated: false },
                  );
                } else {
                  mapRef.current?.animateToRegion(initialRegion, 0);
                }
                onRecenter();
              }}
              accessibilityLabel={t("label.recenterMap")}
            />
          ) : null}
          {onToggleLegend ? (
            <IconButton
              icon="layers"
              onPress={onToggleLegend}
              accessibilityLabel={t("label.toggleLegend")}
            />
          ) : null}
        </View>
      ) : null}

      {attribution ? (
        <View style={styles.attributionBar}>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {attribution}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 240,
    backgroundColor: color.ice,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  fallbackContainer: {
    flex: 1,
    minHeight: 220,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
    justifyContent: "center",
  },
  map: {
    flex: 1,
  },
  controlsColumn: {
    position: "absolute",
    top: space.sm,
    right: space.sm,
    gap: space.xs,
  },
  markerBox: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: color.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  markerBoxSelected: {
    width: 38,
    height: 38,
    borderWidth: 3,
    borderColor: color.primary,
  },
  clusterBox: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    backgroundColor: color.navy,
    borderWidth: 2,
    borderColor: color.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  dragPinBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: color.primary,
    borderWidth: 2,
    borderColor: color.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: radius.full,
    backgroundColor: color.primary,
    borderWidth: 3,
    borderColor: color.surface,
  },
  attributionBar: {
    backgroundColor: color.surfaceAlt,
    borderTopWidth: 1,
    borderColor: color.borderSubtle,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
});
