import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { color, space } from "@/theme/tokens";
import type { WinterMapProps } from "./WinterMap.types";

export type { WinterMapProps };

/**
 * Web/fallback WinterMap (tasks.md §3.6):
 * Never imports react-native-maps; renders the Editorial Grid Mono fallback notice.
 */
export function WinterMap({
  region,
  onFallbackToList,
  onPressEmpty,
  attribution = "MAP UNAVAILABLE ON WEB · USE LIST OR DEVICE",
  style,
  testID,
}: WinterMapProps): ReactElement {
  return (
    <View testID={testID} accessibilityRole="alert" style={[styles.container, style]}>
      <NoticeBanner variant="info" message="MAP UNAVAILABLE ON WEB · USE LIST" />
      <View style={styles.centerBox}>
        <Text variant="monoData" tone="muted">
          VIEWPORT {region.latitude.toFixed(4)}, {region.longitude.toFixed(4)}
        </Text>
        {onPressEmpty ? (
          <ButtonSecondary
            label="SET PIN AT CENTER"
            icon="map-point"
            fullWidth={false}
            onPress={() => onPressEmpty({ lat: region.latitude, lng: region.longitude })}
          />
        ) : null}
        {onFallbackToList ? (
          <ButtonSecondary
            label="OPEN LIST VIEW"
            icon="list"
            fullWidth={false}
            onPress={onFallbackToList}
          />
        ) : null}
      </View>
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
    minHeight: 200,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
    justifyContent: "space-between",
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: space.md,
    gap: space.sm,
  },
  attributionBar: {
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
