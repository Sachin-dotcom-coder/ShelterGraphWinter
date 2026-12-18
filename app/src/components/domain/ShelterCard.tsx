import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import type { PublicShelter, Shelter } from "@/api/client";
import { StatusBadge } from "@/components/ui/Badges";
import { ButtonSecondary } from "@/components/ui/Button";
import { StatCell } from "@/components/ui/ListRow";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { formatBeds, formatDistance, type FormatLang } from "@/lib/format";
import { color, radius, space } from "@/theme/tokens";

export type ShelterLike = PublicShelter | Shelter;

export interface ShelterCardProps {
  shelter: ShelterLike;
  variant?: "community" | "coordinator" | "compact" | "closed";
  distanceKm?: number | null;
  etaMin?: number | null;
  routeSource?: "amazon_location" | "distance_fallback" | "synthetic_fixture";
  selected?: boolean;
  onPress?: () => void;
  onViewOnMap?: () => void;
  onCloseShelter?: () => void;
  testID?: string;
}

export function extractShelterMetrics(shelter: ShelterLike) {
  const isDetailed = "capacity" in shelter;
  const capacity = isDetailed ? shelter.capacity : undefined;
  const occupied = isDetailed ? shelter.occupied : undefined;
  const reserved = isDetailed ? shelter.reserved : undefined;
  const available = isDetailed
    ? Math.max(0, shelter.capacity - shelter.occupied - shelter.reserved)
    : shelter.availableBeds;
  const rawStatus = String(shelter.status).toUpperCase();
  const status = rawStatus === "CLOSED" ? "CLOSED" : available === 0 ? "FULL" : "OPEN";
  const updatedAt = "updatedAt" in shelter ? shelter.updatedAt : undefined;

  return { capacity, occupied, reserved, available, status, updatedAt };
}

export function ShelterCard({
  shelter,
  variant = "community",
  distanceKm,
  selected = false,
  onPress,
  onViewOnMap,
  onCloseShelter,
  testID,
}: ShelterCardProps): ReactElement {
  const { t, i18n: activeI18n } = useTranslation();
  const lang: FormatLang = activeI18n.language === "hi" ? "hi" : "en";
  const { capacity, occupied, reserved, available, status } = extractShelterMetrics(shelter);
  const isClosed = status === "CLOSED" || variant === "closed";
  const isCoordinator = variant === "coordinator";

  const bedsText = t("label.bedsFree", { count: available });
  const distText =
    distanceKm !== undefined && distanceKm !== null ? formatDistance(distanceKm, lang) : null;
  const communitySummary = distText ? `${distText} · ${bedsText}` : bedsText;
  const coordRatioLabel = capacity !== undefined ? formatBeds(available, capacity, lang) : bedsText;
  const progressMax = capacity !== undefined && capacity > 0 ? capacity : Math.max(available, 1);

  const a11ySummary = `${shelter.name}, ${bedsText}${distText ? `, ${distText}` : ""}`;

  const cardBody = (
    <View
      testID={testID}
      style={[
        styles.card,
        isCoordinator ? styles.cardCompact : undefined,
        selected ? styles.cardSelected : undefined,
        isClosed ? styles.cardClosed : undefined,
      ]}
    >
      <View style={styles.header}>
        <Text variant="cardTitle" numberOfLines={2} style={styles.titleText}>
          {shelter.name}
        </Text>
        <StatusBadge status={status} />
      </View>

      {isCoordinator ? (
        <>
          <View style={styles.coordGrid}>
            <View style={styles.coordCell}>
              <StatCell label={t("label.capacity")} value={String(capacity ?? "--")} mono />
            </View>
            <View style={styles.coordCell}>
              <StatCell label={t("label.occupied")} value={String(occupied ?? "--")} mono />
            </View>
            <View style={styles.coordCell}>
              <StatCell label={t("label.reserved")} value={String(reserved ?? "--")} mono />
            </View>
            <View style={styles.coordCell}>
              <StatCell
                label={t("label.available")}
                value={String(available)}
                mono
                inverted={isClosed}
              />
            </View>
          </View>
          <ProgressBar
            value={isClosed ? 0 : available}
            max={progressMax}
            valueLabel={isClosed ? t("label.closed") : coordRatioLabel}
            hatched={isClosed}
          />
          <View style={styles.coordActions}>
            {onViewOnMap ? (
              <View style={styles.coordBtn}>
                <ButtonSecondary label={t("btn.openMap")} icon="map-point" onPress={onViewOnMap} />
              </View>
            ) : null}
            {onCloseShelter && !isClosed ? (
              <View style={styles.coordBtn}>
                <ButtonSecondary
                  label={t("btn.closeShelter")}
                  icon="lock-keyhole"
                  onPress={onCloseShelter}
                />
              </View>
            ) : null}
          </View>
        </>
      ) : (
        <Text variant="monoData" tone="muted" numberOfLines={1}>
          {communitySummary}
        </Text>
      )}
    </View>
  );

  if (onPress && !isClosed) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11ySummary}
        onPress={onPress}
        style={({ pressed }) => [styles.pressable, pressed ? styles.pressed : undefined]}
      >
        {cardBody}
      </Pressable>
    );
  }

  return (
    <View accessible accessibilityLabel={a11ySummary}>
      {cardBody}
    </View>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minHeight: 48,
  },
  pressed: {
    opacity: 0.9,
  },
  card: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.cardPadding,
    gap: space.sm,
  },
  cardCompact: {
    padding: space.cardPaddingCompact,
    gap: space.md,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: color.borderStrong,
  },
  cardClosed: {
    backgroundColor: color.surfaceMuted,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  titleText: {
    flex: 1,
  },
  coordGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.xs,
  },
  coordCell: {
    flexBasis: "48%",
    flexGrow: 1,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  coordActions: {
    flexDirection: "row",
    gap: space.sm,
  },
  coordBtn: {
    flex: 1,
  },
});
