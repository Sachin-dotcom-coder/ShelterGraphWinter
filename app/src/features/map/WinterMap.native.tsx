import { useRef, useState, type ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { PROVIDER_GOOGLE, type Region } from "react-native-maps";
import Constants from "expo-constants";
import { ErrorState } from "@/components/domain/StateEmptyError";
import { IconButton } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { color, space } from "@/theme/tokens";
import { WINTERLINK_GRAYSCALE_MAP_STYLE } from "./mapStyles";
import type { WinterMapProps } from "./WinterMap.types";

export type { WinterMapProps };

export function WinterMap({
  region,
  onRegionChange,
  onPressEmpty,
  onFallbackToList,
  onLocateMe,
  onRecenter,
  onToggleLegend,
  showControls = true,
  onMapInteractionChange,
  attribution = "MAP DATA © GOOGLE · SYNTHETIC OVERLAY",
  children,
  style,
  testID,
}: WinterMapProps): ReactElement {
  const mapRef = useRef<MapView | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const configured = Constants.expoConfig?.extra?.nativeMapsConfigured === true;

  if (mapFailed || !configured) {
    return (
      <View style={[styles.fallbackContainer, style]} testID={testID}>
        <ErrorState
          title="MAP UNAVAILABLE · USE LIST"
          body="Basemap tiles could not be loaded on this device. Shelter availability and verification remain fully functional in list view."
          retryLabel={onFallbackToList ? "OPEN LIST VIEW" : "RETRY MAP"}
          onRetry={onFallbackToList ?? (() => setMapFailed(false))}
        />
      </View>
    );
  }

  return (
    <View
      testID={testID}
      style={[styles.container, style]}
      onTouchStart={() => onMapInteractionChange?.(true)}
      onTouchEnd={() => onMapInteractionChange?.(false)}
      onTouchCancel={() => onMapInteractionChange?.(false)}
    >
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        customMapStyle={WINTERLINK_GRAYSCALE_MAP_STYLE}
        initialRegion={region}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        onRegionChangeComplete={(r: Region) => onRegionChange?.(r)}
        onPress={(e) => {
          const coord = e.nativeEvent?.coordinate;
          if (coord) {
            onPressEmpty?.({ lat: coord.latitude, lng: coord.longitude });
          }
        }}
        onMapReady={() => setMapFailed(false)}
      >
        {children}
      </MapView>

      {showControls ? (
        <View style={styles.controlsColumn}>
          {onLocateMe ? (
            <IconButton icon="gps" onPress={onLocateMe} accessibilityLabel="Locate me" />
          ) : null}
          {onRecenter ? (
            <IconButton
              icon="map-point"
              onPress={() => {
                mapRef.current?.animateToRegion(region, 0);
                onRecenter();
              }}
              accessibilityLabel="Recenter map"
            />
          ) : null}
          {onToggleLegend ? (
            <IconButton
              icon="layers"
              onPress={onToggleLegend}
              accessibilityLabel="Toggle map legend"
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.attributionBar}>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {attribution}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 240,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
    position: "relative",
  },
  fallbackContainer: {
    flex: 1,
    padding: space.md,
    backgroundColor: color.surface,
  },
  map: {
    flex: 1,
  },
  controlsColumn: {
    position: "absolute",
    right: space.md,
    bottom: 36,
    backgroundColor: color.border,
    gap: 1,
  },
  attributionBar: {
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
