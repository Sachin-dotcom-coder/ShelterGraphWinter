import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { formatLocalTime } from "@/lib/format";
import { REQUEST_STEPS, type RequestLifecycleStatus } from "@/lib/stateMachines";
import { color, space } from "@/theme/tokens";
import type { SolarIconName } from "../../../assets/icons/solar";

const STEP_COPY: Record<
  Exclude<RequestLifecycleStatus, "CANCELLED">,
  { label: string; icon: SolarIconName }
> = {
  PENDING_VERIFICATION: { label: "PENDING VERIFICATION", icon: "clock-circle" },
  VERIFIED: { label: "VERIFIED", icon: "checklist-minimalistic" },
  RESERVED: { label: "RESERVED", icon: "shield-check" },
  PICKED_UP: { label: "PICKED UP", icon: "bus" },
  ADMITTED: { label: "ADMITTED", icon: "home-2" },
};

export interface StatusTimelineProps {
  currentStatus: RequestLifecycleStatus;
  selfTravel?: boolean;
  timestamps?: Partial<Record<RequestLifecycleStatus, string>>;
  testID?: string;
}

export function StatusTimeline({
  currentStatus,
  selfTravel = false,
  timestamps = {},
  testID,
}: StatusTimelineProps): ReactElement {
  const currentIdx = REQUEST_STEPS.indexOf(
    currentStatus === "CANCELLED" ? "PENDING_VERIFICATION" : currentStatus,
  );

  return (
    <View testID={testID} accessibilityRole="list" style={styles.container}>
      {REQUEST_STEPS.map((step, index) => {
        const isSkipped = selfTravel && step === "PICKED_UP";
        const isCurrent = currentStatus !== "CANCELLED" && step === currentStatus;
        const isCompleted = !isSkipped && currentStatus !== "CANCELLED" && currentIdx > index;
        const meta = STEP_COPY[step];
        const stepNum = String(index + 1).padStart(2, "0");
        const ts = timestamps[step];

        const stateLabel = isSkipped
          ? "SKIPPED (SELF-TRAVEL)"
          : isCurrent
            ? ts
              ? `CURRENT · ${formatLocalTime(ts)}`
              : "CURRENT"
            : isCompleted
              ? ts
                ? `COMPLETED · ${formatLocalTime(ts)}`
                : "COMPLETED"
              : "UPCOMING";

        return (
          <View
            key={step}
            accessibilityLabel={`Step ${index + 1} of ${REQUEST_STEPS.length}, ${meta.label}: ${stateLabel}`}
            style={[
              styles.row,
              index > 0 ? styles.rowSeparator : undefined,
              isCurrent
                ? styles.rowCurrent
                : isSkipped
                  ? styles.rowSkipped
                  : !isCompleted
                    ? styles.rowUpcoming
                    : styles.rowCompleted,
            ]}
          >
            <View
              style={[
                styles.numberCol,
                isCompleted ? styles.numberColCompleted : undefined,
                isCurrent ? styles.numberColCurrent : undefined,
              ]}
            >
              <Text variant="monoData" tone={isCompleted || isCurrent ? "inverse" : "muted"}>
                {stepNum}
              </Text>
            </View>
            <View style={styles.contentCol}>
              <View style={styles.labelRow}>
                <Icon
                  name={meta.icon}
                  variant={isCurrent ? "bold" : "linear"}
                  size={16}
                  colorToken={
                    isCurrent ? "surface" : isCompleted ? "onSurface" : "onSurfaceVariant"
                  }
                />
                <Text
                  variant="labelUppercase"
                  tone={isCurrent ? "inverse" : isCompleted ? "default" : "muted"}
                >
                  {meta.label}
                </Text>
              </View>
              <Text variant="monoData" tone={isCurrent ? "inverse" : "muted"}>
                {stateLabel}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "stretch",
  },
  rowSeparator: {
    borderTopWidth: 1,
    borderColor: color.border,
  },
  rowCompleted: {
    backgroundColor: color.surfaceAlt,
  },
  rowCurrent: {
    backgroundColor: color.onSurface,
  },
  rowUpcoming: {
    backgroundColor: color.surface,
    borderStyle: "dashed",
  },
  rowSkipped: {
    backgroundColor: color.surfaceMuted,
  },
  numberCol: {
    width: 48,
    borderRightWidth: 1,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surface,
  },
  numberColCompleted: {
    backgroundColor: color.onSurface,
  },
  numberColCurrent: {
    backgroundColor: color.onSurface,
    borderColor: color.surfaceMuted,
  },
  contentCol: {
    flex: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    justifyContent: "center",
    gap: space.xs,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
});
