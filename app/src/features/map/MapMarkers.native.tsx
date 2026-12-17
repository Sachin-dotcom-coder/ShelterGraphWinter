import { memo, type ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Marker } from "react-native-maps";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { color, radius } from "@/theme/tokens";
import type {
  ClusterMapMarkerProps,
  PickupPinMarkerProps,
  RequestCoarseMarkerProps,
  ShelterMapMarkerProps,
  TeamMapMarkerProps,
  UserLocationOverlayProps,
} from "./MapMarkers.types";

export type {
  ClusterMapMarkerProps,
  PickupPinMarkerProps,
  RequestCoarseMarkerProps,
  ShelterMapMarkerProps,
  TeamMapMarkerProps,
  UserLocationOverlayProps,
};

export const ShelterMapMarker = memo(function ShelterMapMarker({
  id,
  coordinate,
  selected = false,
  closed = false,
  onPress,
  testID,
}: ShelterMapMarkerProps): ReactElement {
  return (
    <Marker
      identifier={id}
      testID={testID}
      coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
      onPress={onPress}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.hitTarget}>
        <View
          style={[
            styles.squareMarker,
            selected ? styles.markerSelected : closed ? styles.markerClosed : styles.markerBlack,
          ]}
        >
          <Icon
            name={closed ? "lock-keyhole" : "home-2"}
            variant={selected ? "bold" : "linear"}
            size={16}
            colorToken={selected ? "onPrimary" : "surface"}
          />
        </View>
      </View>
    </Marker>
  );
});

export const ClusterMapMarker = memo(function ClusterMapMarker({
  id,
  coordinate,
  count,
  onPress,
}: ClusterMapMarkerProps): ReactElement {
  return (
    <Marker
      identifier={id}
      coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
      onPress={onPress}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.hitTarget}>
        <View style={[styles.squareMarker, styles.markerBlack]}>
          <Text variant="monoData" tone="inverse">
            {String(count)}
          </Text>
        </View>
      </View>
    </Marker>
  );
});

export const TeamMapMarker = memo(function TeamMapMarker({
  id,
  coordinate,
  selected = false,
  onPress,
}: TeamMapMarkerProps): ReactElement {
  return (
    <Marker
      identifier={id}
      coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
      onPress={onPress}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.hitTarget}>
        <View
          style={[styles.squareMarker, selected ? styles.markerSelected : styles.markerOutlined]}
        >
          <Icon
            name="bus"
            variant={selected ? "bold" : "linear"}
            size={16}
            colorToken={selected ? "onPrimary" : "onSurface"}
          />
        </View>
      </View>
    </Marker>
  );
});

export const RequestCoarseMarker = memo(function RequestCoarseMarker({
  id,
  coordinate,
  selected = false,
  onPress,
}: RequestCoarseMarkerProps): ReactElement {
  return (
    <Marker
      identifier={id}
      coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
      onPress={onPress}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.hitTarget}>
        <View
          style={[styles.requestSquare, selected ? styles.markerSelected : styles.markerOutlined]}
        />
      </View>
    </Marker>
  );
});

export const PickupPinMarker = memo(function PickupPinMarker({
  coordinate,
  draggable = false,
  onDragEnd,
}: PickupPinMarkerProps): ReactElement {
  return (
    <Marker
      coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
      draggable={draggable}
      onDragEnd={(e) => {
        const { latitude, longitude } = e.nativeEvent.coordinate;
        onDragEnd?.({ lat: latitude, lng: longitude });
      }}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.hitTarget}>
        <View style={[styles.squareMarker, styles.markerSelected]}>
          <Icon name="map-point" variant="bold" size={16} colorToken="onPrimary" />
        </View>
      </View>
    </Marker>
  );
});

export function UserLocationOverlay({
  coordinate,
  accuracyMeters = 25,
}: UserLocationOverlayProps): ReactElement {
  return (
    <>
      <Circle
        center={{ latitude: coordinate.lat, longitude: coordinate.lng }}
        radius={Math.max(10, accuracyMeters)}
        strokeColor={color.border}
        strokeWidth={1}
        fillColor="rgba(0, 0, 0, 0.08)"
      />
      <Marker
        coordinate={{ latitude: coordinate.lat, longitude: coordinate.lng }}
        tracksViewChanges={false}
        anchor={{ x: 0.5, y: 0.5 }}
      >
        <View style={styles.userDotOuter}>
          <View style={styles.userDotInner} />
        </View>
      </Marker>
    </>
  );
}

const styles = StyleSheet.create({
  hitTarget: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  squareMarker: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.none,
    alignItems: "center",
    justifyContent: "center",
  },
  requestSquare: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: color.border,
    borderRadius: radius.none,
  },
  markerBlack: {
    backgroundColor: color.onSurface,
  },
  markerSelected: {
    backgroundColor: color.primary,
    borderColor: color.border,
  },
  markerClosed: {
    backgroundColor: color.onSurface,
    borderStyle: "dashed",
  },
  markerOutlined: {
    backgroundColor: color.surfaceAlt,
    borderColor: color.border,
  },
  userDotOuter: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
  },
  userDotInner: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: color.primary,
  },
});
