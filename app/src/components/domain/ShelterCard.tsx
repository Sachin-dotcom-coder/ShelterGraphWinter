import type { ReactElement } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { PublicShelter, Shelter } from "@/api/client";
import { Badge, StatusBadge } from "@/components/ui/Badges";
import { ButtonSecondary } from "@/components/ui/Button";
import { HairlineGrid } from "@/components/ui/HairlineGrid";
import { StatCell } from "@/components/ui/ListRow";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { formatBeds, formatDistance, formatEta, formatLocalTime } from "@/lib/format";
import { color, space } from "@/theme/tokens";
import type { SolarIconName } from "../../../assets/icons/solar";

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

const SUITABILITY_LABEL: Record<string, { label: string; icon: SolarIconName }> = {
  general: { label: "GENERAL", icon: "home-2" },
  family: { label: "FAMILY", icon: "users-group-rounded" },
  women: { label: "WOMEN", icon: "women" },
  medical: { label: "MEDICAL", icon: "medical-kit" },
  elderly: { label: "ELDERLY", icon: "accessibility" },
};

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
  etaMin,
  routeSource,
  selected = false,
  onPress,
  onViewOnMap,
  onCloseShelter,
  testID,
}: ShelterCardProps): ReactElement {
  const { capacity, occupied, reserved, available, status, updatedAt } =
    extractShelterMetrics(shelter);
  const isClosed = status === "CLOSED" || variant === "closed";
  const bedRatioLabel =
    capacity !== undefined ? formatBeds(available, capacity) : `${available} OPEN`;
  const used = capacity !== undefined ? Math.max(0, capacity - available) : 0;
  const progressMax = capacity !== undefined && capacity > 0 ? capacity : Math.max(available, 1);
  const progressVal = capacity !== undefined ? available : available;
  void used;

  const suitabilityText =
    shelter.suitability.length > 0
      ? shelter.suitability.map((s) => SUITABILITY_LABEL[s]?.label ?? s.toUpperCase()).join(" · ")
      : "GENERAL";

  const firstSuitabilityIcon: SolarIconName =
    SUITABILITY_LABEL[shelter.suitability[0] ?? "general"]?.icon ?? "home-2";

  const distanceText =
    distanceKm !== undefined && distanceKm !== null
      ? `${formatDistance(distanceKm)}${etaMin ? ` · ${formatEta(etaMin)}` : ""}`
      : formatBeds(available, capacity);

  const routeCaption =
    routeSource === "amazon_location"
      ? "ROUTE: AMAZON LOCATION"
      : routeSource === "distance_fallback"
        ? "ESTIMATE: STRAIGHT LINE"
        : routeSource === "synthetic_fixture"
          ? "ROUTE: SYNTHETIC FIXTURE"
          : undefined;

  const a11ySummary = `${shelter.name}, ${available} beds available${
    capacity !== undefined ? ` of ${capacity}` : ""
  }, status ${status}${distanceKm !== undefined && distanceKm !== null ? `, ${formatDistance(distanceKm)}` : ""}`;

  const cardBody = (
    <View
      testID={testID}
      style={[
        styles.card,
        selected ? styles.cardSelected : undefined,
        isClosed ? styles.cardClosed : undefined,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleCol}>
          <View style={styles.titleRow}>
            <Text variant="cardTitle" numberOfLines={2} style={styles.titleText}>
              {isClosed ? `${shelter.name.toUpperCase()} · CLOSED` : shelter.name.toUpperCase()}
            </Text>
          </View>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {shelter.id.toUpperCase()}
            {updatedAt ? ` · UPDATED ${formatLocalTime(updatedAt)}` : ""}
            {routeCaption ? ` · ${routeCaption}` : ""}
          </Text>
        </View>
        <Badge label={distanceText} />
      </View>

      {variant === "coordinator" ? (
        <HairlineGrid columns={2} bordered={false} style={styles.gridBorderTop}>
          <StatCell label="CAPACITY" value={String(capacity ?? "--")} mono />
          <StatCell label="OCCUPIED" value={String(occupied ?? "--")} mono />
          <StatCell label="RESERVED" value={String(reserved ?? "--")} mono />
          <StatCell label="AVAILABLE" value={String(available)} mono inverted={isClosed} />
        </HairlineGrid>
      ) : (
        <HairlineGrid
          columns={variant === "compact" ? 2 : 3}
          bordered={false}
          style={styles.gridBorderTop}
        >
          <StatCell label="BEDS OPEN" value={bedRatioLabel} mono />
          <View style={styles.suitabilityCell}>
            <Text variant="labelUppercaseSm" tone="muted">
              SUITABLE FOR
            </Text>
            <View style={styles.suitabilityRow}>
              <Icon name={firstSuitabilityIcon} size={16} />
              <Text variant="labelUppercase" numberOfLines={1} style={styles.suitabilityLabel}>
                {suitabilityText}
              </Text>
            </View>
          </View>
          <View style={[styles.statusCell, isClosed ? styles.statusCellClosed : undefined]}>
            <Text variant="labelUppercaseSm" tone={isClosed ? "inverse" : "muted"}>
              STATUS
            </Text>
            <StatusBadge status={status} />
          </View>
        </HairlineGrid>
      )}

      <View style={styles.progressSection}>
        <ProgressBar
          value={isClosed ? 0 : progressVal}
          max={progressMax}
          valueLabel={isClosed ? "CLOSED" : bedRatioLabel}
          hatched={isClosed}
        />
      </View>

      {variant === "coordinator" ? (
        <View style={styles.coordActions}>
          {onViewOnMap ? (
            <View style={styles.coordBtn}>
              <ButtonSecondary label="VIEW ON MAP" icon="map-point" onPress={onViewOnMap} />
            </View>
          ) : null}
          {onCloseShelter && !isClosed ? (
            <View style={styles.coordBtn}>
              <ButtonSecondary label="CLOSE SHELTER" icon="lock-keyhole" onPress={onCloseShelter} />
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.footerRow}>
          <Text variant="caption" tone="muted">
            {isClosed ? "SHELTER CLOSED · UNAVAILABLE" : "AVAILABLE, NOT RESERVED"}
          </Text>
        </View>
      )}
    </View>
  );

  if (!onPress) return cardBody;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11ySummary}
      accessibilityState={{ selected, disabled: isClosed && variant === "community" }}
      onPress={onPress}
    >
      {cardBody}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
  },
  cardSelected: {
    borderColor: color.primary,
  },
  cardClosed: {
    backgroundColor: color.surface,
  },
  header: {
    padding: space.md,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space.md,
  },
  titleCol: {
    flex: 1,
    gap: space.xs,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  titleText: {
    flex: 1,
  },
  gridBorderTop: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.border,
  },
  suitabilityCell: {
    backgroundColor: color.surfaceAlt,
    padding: space.md,
    gap: space.xs,
  },
  suitabilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  suitabilityLabel: {
    flex: 1,
  },
  statusCell: {
    backgroundColor: color.surfaceAlt,
    padding: space.md,
    gap: space.xs,
  },
  statusCellClosed: {
    backgroundColor: color.onSurface,
  },
  progressSection: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  footerRow: {
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
  },
  coordActions: {
    flexDirection: "row",
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
  },
  coordBtn: {
    flex: 1,
  },
});
