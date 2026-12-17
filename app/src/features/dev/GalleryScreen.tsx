import { useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { MapLegend, RoleChip } from "@/components/domain/MapLegend";
import { ShelterCard } from "@/components/domain/ShelterCard";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusTimeline } from "@/components/domain/StatusTimeline";
import { Badge, StatusBadge, UrgencyBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  IconButton,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Divider, Strip } from "@/components/ui/HairlineGrid";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { Icon } from "@/components/ui/Icon";
import { Checkbox, Stepper, TextField, ToggleStrip } from "@/components/ui/Inputs";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { INITIAL_SHELTERS, shelterToPublic } from "@/mocks/fixtures/data";
import { color, space } from "@/theme/tokens";
import { SOLAR_ICON_NAMES } from "../../../assets/icons/solar";

export function GalleryScreen(): ReactElement {
  const [chipVal, setChipVal] = useState<"MAP" | "LIST">("LIST");
  const [stepperVal, setStepperVal] = useState(3);
  const [checked, setChecked] = useState(true);
  const [toggle, setToggle] = useState(false);
  const [textVal, setTextVal] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const openShelter = shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:02:00Z");
  const closedShelter = shelterToPublic(INITIAL_SHELTERS[4]!, "2026-12-17T14:02:00Z");

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Strip label="WINTERLINK DESIGN SYSTEM GALLERY (B15)" mono />

        <GroupHeader label="TYPOGRAPHY" />
        <View style={styles.block}>
          <HeroNumeral
            value={142}
            kicker="BEDS AVAILABLE NEARBY"
            caption="UPDATED 14:02 · NOT A RESERVATION"
            accessibilityLabel="142 beds available nearby"
          />
          <HeroNumeral
            value="1,284"
            kicker="LARGE DIGIT AUTOSCALE TEST"
            accessibilityLabel="1,284 items"
          />
          <Text variant="headlineLg">HEADLINE LG · SHELTER NAME</Text>
          <Text variant="headlineMd">HEADLINE MD · SECTION HEADER</Text>
          <Text variant="cardTitle">CARD TITLE · QUEUE ROW TITLE</Text>
          <Text variant="bodyMd">
            Body copy is 16px Instrument Sans Regular, justified with normal Android hyphenation for
            editorial legibility on dense screens.
          </Text>
          <Text variant="labelUppercase">LABEL UPPERCASE · +0.1EM TRACKING</Text>
          <Text variant="labelUppercaseSm" tone="muted">
            LABEL UPPERCASE SM · NON-CRITICAL MICRO-METADATA
          </Text>
          <Text variant="caption" tone="muted">
            CAPTION · ROUTE: AMAZON LOCATION · UPDATED 14:02
          </Text>
          <Text variant="monoData">MONO DATA · 12/40 · 3.2 KM · 14 MIN · SH-014</Text>
        </View>

        <GroupHeader label="BUTTONS & CONTROLS (AT MOST ONE RED)" />
        <View style={styles.block}>
          <ButtonPrimary label="PRIMARY CTA (ONE RED)" icon="hand-heart" onPress={() => {}} />
          <ButtonPrimary label="DISABLED PRIMARY" disabled onPress={() => {}} />
          <ButtonPrimary label="LOADING" loading onPress={() => {}} />
          <ButtonSecondary label="SECONDARY ACTION" icon="eye" onPress={() => setSheetOpen(true)} />
          <ButtonText label="TEXT ACTION" onPress={() => {}} />
          <View style={styles.row}>
            <IconButton icon="gps" onPress={() => {}} accessibilityLabel="Locate" />
            <IconButton icon="layers" onPress={() => {}} accessibilityLabel="Layers" />
            <IconButton icon="refresh" onPress={() => {}} accessibilityLabel="Refresh" />
          </View>
        </View>

        <GroupHeader label="CHIPS, INPUTS, STEPPER, CHECKBOX, TOGGLE" />
        <View style={styles.block}>
          <ChipStrip
            value={chipVal}
            onChange={setChipVal}
            options={[
              { value: "MAP", label: "MAP", icon: "map" },
              { value: "LIST", label: "LIST", icon: "list" },
            ]}
          />
          <TextField
            label="SEARCH / NOTES"
            placeholder="ENTER ZONE OR SHELTER ID"
            value={textVal}
            onChangeText={setTextVal}
          />
          <Stepper label="GROUP SIZE" value={stepperVal} onChange={setStepperVal} />
          <Checkbox
            label="I AGREE TO SHARE MY EXACT LOCATION"
            checked={checked}
            onChange={setChecked}
          />
          <ToggleStrip label="SELF TRAVEL" value={toggle} onChange={setToggle} />
        </View>

        <GroupHeader label="BANNERS, BADGES & PROGRESS" />
        <View style={styles.block}>
          <NoticeBanner
            variant="disclaimer"
            message="PROTOTYPE · SYNTHETIC DATA · IN A REAL EMERGENCY CALL LOCAL EMERGENCY SERVICES"
          />
          <NoticeBanner
            variant="stale"
            message="STALE · RETRYING"
            actionLabel="REFRESH"
            onAction={() => {}}
          />
          <NoticeBanner variant="offline" message="OFFLINE · SHOWING SAVED DATA" />
          <NoticeBanner variant="error" message="INVALID GROUP SIZE" refId="ERR-01" />
          <View style={styles.wrapRow}>
            <UrgencyBadge urgency="LOW" />
            <UrgencyBadge urgency="MEDIUM" />
            <UrgencyBadge urgency="HIGH" />
            <UrgencyBadge urgency="CRITICAL" />
          </View>
          <View style={styles.wrapRow}>
            <StatusBadge status="PENDING_VERIFICATION" />
            <StatusBadge status="VERIFIED" />
            <StatusBadge status="RESERVED" />
            <StatusBadge status="NEEDS_REVIEW" />
            <StatusBadge status="PROPOSED" dashed />
            <StatusBadge status="CLOSED" />
            <RoleChip role="COORDINATOR" />
            <Badge label="SH-014" />
          </View>
          <ProgressBar label="OPEN BEDS" value={12} max={40} valueLabel="12/40" />
          <ProgressBar label="CLOSED SHELTER" value={0} max={40} valueLabel="CLOSED" hatched />
        </View>

        <GroupHeader label="DOMAIN COMPONENTS" />
        <View style={styles.block}>
          <FreshnessCaption updatedAt="2026-12-17T14:02:00Z" />
          <MapLegend />
          <DataGrid
            items={[
              { label: "CAPACITY", value: "40", mono: true },
              { label: "AVAILABLE", value: "12", mono: true },
              { label: "ETA", value: "14 MIN", mono: true },
              { label: "SOURCE", value: "AMAZON LOCATION" },
            ]}
          />
          <ShelterCard
            shelter={openShelter}
            distanceKm={3.2}
            etaMin={11}
            routeSource="amazon_location"
          />
          <ShelterCard shelter={closedShelter} />
          <ShelterCard shelter={INITIAL_SHELTERS[0]!} variant="coordinator" />
          <StatusTimeline currentStatus="VERIFIED" />
          <ListRow
            leadingIcon="users-group-rounded"
            title="GROUP OF 4 · COMMUNITY REPORT"
            meta="28.65, 77.22 · 12 MIN AGO"
            trailingSlot={<Badge label="REQ-101" />}
            onPress={() => {}}
          />
          <EmptyState title="NO ACTIVE REQUEST" body="Constructivist empty state example." />
          <ErrorState
            body="Sample error state with ref."
            requestId="REQ-ERR-99"
            onRetry={() => {}}
          />
        </View>

        <GroupHeader label={`SOLAR ICON VOCABULARY (${SOLAR_ICON_NAMES.length})`} />
        <View style={styles.iconGrid}>
          {SOLAR_ICON_NAMES.map((name) => (
            <View key={name} style={styles.iconCell}>
              <Icon name={name} size={20} />
              <Text variant="labelUppercaseSm" numberOfLines={1}>
                {name}
              </Text>
            </View>
          ))}
        </View>

        <Divider />

        <BottomSheet
          visible={sheetOpen}
          title="CONFIRM SAMPLE SHEET"
          onClose={() => setSheetOpen(false)}
          confirmAction={{
            label: "CONFIRM",
            onConfirm: () => setSheetOpen(false),
          }}
        >
          <Text variant="bodyMd" align="left">
            Instant zero-easing bottom sheet with flat 1px top border and overlayScrim backdrop.
          </Text>
        </BottomSheet>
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
  block: {
    padding: space.md,
    gap: space.md,
  },
  row: {
    flexDirection: "row",
    gap: space.sm,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.xs,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: space.md,
    gap: space.xs,
  },
  iconCell: {
    width: 96,
    padding: space.xs,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surfaceAlt,
    alignItems: "center",
    gap: space.xs,
  },
});
