import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { REQUEST_STEPS, type RequestLifecycleStatus } from "@/lib/stateMachines";
import { color, radius, space } from "@/theme/tokens";
import type { SolarIconName } from "../../../assets/icons/solar";

const STEP_COPY: Record<
  Exclude<RequestLifecycleStatus, "CANCELLED">,
  { labelKey: string; icon: SolarIconName }
> = {
  PENDING_VERIFICATION: { labelKey: "label.statusWaiting", icon: "hourglass" },
  VERIFIED: { labelKey: "label.statusVerified", icon: "check-circle" },
  RESERVED: { labelKey: "label.statusReserved", icon: "home-2" },
  PICKED_UP: { labelKey: "label.statusPickedUp", icon: "bus" },
  ADMITTED: { labelKey: "label.statusAdmitted", icon: "shield-check" },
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
  testID,
}: StatusTimelineProps): ReactElement {
  const { t } = useTranslation();
  const isCancelled = currentStatus === "CANCELLED";
  const currentIdx = isCancelled ? -1 : REQUEST_STEPS.indexOf(currentStatus);

  const visibleCurrentLabel = isCancelled
    ? t("label.statusCancelled")
    : t(STEP_COPY[currentStatus]?.labelKey ?? "label.statusWaiting");

  return (
    <View testID={testID} accessibilityRole="list" style={styles.container}>
      <View style={styles.dotsRow}>
        {REQUEST_STEPS.map((step, index) => {
          const isSkipped = selfTravel && step === "PICKED_UP";
          const isCurrent = !isCancelled && step === currentStatus;
          const isCompleted = !isSkipped && !isCancelled && currentIdx > index;
          const meta = STEP_COPY[step];

          return (
            <View key={step} style={styles.stepSlot}>
              {index > 0 ? (
                <View
                  style={[
                    styles.connector,
                    isCompleted || isCurrent ? styles.connectorDone : undefined,
                  ]}
                />
              ) : null}
              <View
                accessible
                accessibilityLabel={`${t(meta.labelKey)}`}
                style={[
                  styles.dot,
                  isCurrent
                    ? styles.dotCurrent
                    : isCompleted
                      ? styles.dotCompleted
                      : isSkipped
                        ? styles.dotSkipped
                        : styles.dotUpcoming,
                ]}
              >
                <Icon
                  name={isSkipped ? "minus" : isCompleted ? "check" : meta.icon}
                  variant={isCurrent ? "bold" : "linear"}
                  size={16}
                  colorToken={isCurrent ? "onNavy" : isCompleted ? "navy" : "onSurfaceVariant"}
                />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.currentLabelRow}>
        <Text variant="label" tone="navy">
          {visibleCurrentLabel}
        </Text>
        {selfTravel ? (
          <Text variant="caption" tone="muted">
            {t("label.selfTravel")}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceAlt,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepSlot: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  connector: {
    position: "absolute",
    left: "-50%",
    right: "50%",
    height: 2,
    backgroundColor: color.surfaceMuted,
    zIndex: 0,
  },
  connectorDone: {
    backgroundColor: color.navy,
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  dotCurrent: {
    backgroundColor: color.navy,
    borderColor: color.navy,
    width: 36,
    height: 36,
  },
  dotCompleted: {
    backgroundColor: color.iceStrong,
    borderColor: color.navy,
  },
  dotSkipped: {
    backgroundColor: color.surfaceMuted,
    borderColor: color.borderSubtle,
  },
  dotUpcoming: {
    backgroundColor: color.surfaceAlt,
    borderColor: color.border,
  },
  currentLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
});
