import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ButtonSecondary } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { color, radius, space } from "@/theme/tokens";
import type { WinterMapProps } from "./WinterMap.types";

export type { WinterMapProps };

/**
 * Platform-neutral WinterMap fallback (used in Node/SSR tests and fallback states).
 * Never imports react-native-maps or maplibre-gl runtime.
 */
export function WinterMap({
  center,
  onFallbackToList,
  onMapPress,
  onStatus,
  attribution,
  style,
  testID,
}: WinterMapProps): ReactElement {
  const { t } = useTranslation();

  return (
    <View testID={testID ?? "map-container"} style={[styles.container, style]}>
      <NoticeBanner
        variant="info"
        message={t("msg.mapLoadError")}
        actionLabel={onStatus ? t("btn.retry") : undefined}
        onAction={onStatus ? () => onStatus("loading") : undefined}
      />
      <View style={styles.centerBox}>
        <Text variant="monoData" tone="muted">
          {`${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}`}
        </Text>
        {onMapPress ? (
          <ButtonSecondary
            label={t("btn.usePin")}
            icon="map-point"
            fullWidth={false}
            onPress={() => onMapPress(center)}
          />
        ) : null}
        {onFallbackToList ? (
          <ButtonSecondary
            label={t("btn.openList")}
            icon="list"
            fullWidth={false}
            onPress={onFallbackToList}
          />
        ) : null}
      </View>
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
    minHeight: 200,
    backgroundColor: color.ice,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    overflow: "hidden",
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
    backgroundColor: color.surfaceAlt,
    borderTopWidth: 1,
    borderColor: color.borderSubtle,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
