import { useEffect, useRef, type ReactElement } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { StatusTimeline } from "@/components/domain/StatusTimeline";
import { ButtonSecondary } from "@/components/ui/Button";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { getRequestStepNumber, isTerminalRequestStatus } from "@/lib/stateMachines";
import { queryKeys } from "@/state/queryClient";
import { useCurrentRequestStore } from "@/state/stores";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { STATUS_EXPLANATION_COPY } from "./copy";

export function MyStatusScreen(): ReactElement {
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const requestId = useCurrentRequestStore((s) => s.requestId);
  const hydrated = useCurrentRequestStore((s) => s.hydrated);
  const hydrate = useCurrentRequestStore((s) => s.hydrate);
  const setRequestId = useCurrentRequestStore((s) => s.setRequestId);

  useEffect(() => {
    if (!hydrated) {
      void hydrate();
    }
  }, [hydrated, hydrate]);

  const query = useQuery({
    queryKey: queryKeys.requests.detail(requestId ?? "none"),
    queryFn: () => appTransport.getRequest(requestId!, null),
    enabled: Boolean(requestId),
    staleTime: 5_000,
  });

  const appError = query.error ? mapErrorToAppError(query.error) : null;

  useEffect(() => {
    if (appError && (appError.status === 403 || appError.status === 404)) {
      void setRequestId(null);
    }
  }, [appError, setRequestId]);

  const currentStatus = query.data?.status ?? "PENDING_VERIFICATION";
  const lastAnnouncedRef = useRef<string | null>(null);

  useEffect(() => {
    if (query.data?.status && lastAnnouncedRef.current !== query.data.status) {
      if (lastAnnouncedRef.current !== null) {
        AccessibilityInfo.announceForAccessibility(
          `Status updated: ${query.data.status.replace(/_/g, " ").toLowerCase()}`,
        );
      }
      lastAnnouncedRef.current = query.data.status;
    }
  }, [query.data?.status]);
  const isTerminal = query.data ? isTerminalRequestStatus(query.data.status) : false;

  usePollWhileFocused({
    enabled: Boolean(requestId && query.data),
    isTerminal,
    intervalMs: 5000,
    errorCount: query.failureCount,
    refetch: () => query.refetch(),
  });

  if (!requestId) {
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <EmptyState
          title="NO ACTIVE REQUEST"
          body="You have not submitted an assistance request from this device yet. Browse nearby shelters or submit a request when needed."
          actionLabel="REQUEST ASSISTANCE"
          onAction={() => router.push("/community/location")}
        />
      </ScrollView>
    );
  }

  if (query.isLoading && !query.data) {
    return (
      <View style={styles.content}>
        <View style={styles.skeletonHero} />
        <View style={styles.skeletonTimeline} />
      </View>
    );
  }

  const req = query.data;
  const selfTravel = req?.approvedMode === "SELF_TRAVEL";
  const stepInfo = getRequestStepNumber(currentStatus, selfTravel);
  const stepDisplay =
    currentStatus === "CANCELLED"
      ? "00/05"
      : `${String(stepInfo.current).padStart(2, "0")}/${String(stepInfo.total).padStart(2, "0")}`;

  const isStale = query.isError || !isOnline;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {isStale ? (
        <NoticeBanner
          variant={isOnline ? "stale" : "offline"}
          message={
            isOnline
              ? "STALE · RETRYING STATUS CHECK"
              : "OFFLINE · SHOWING LAST KNOWN REQUEST STATUS"
          }
          refId={appError?.requestId}
        />
      ) : null}

      <HeroNumeral
        testID={TEST_IDS.myStatusHeroStep}
        value={stepDisplay}
        kicker={`REQUEST ${req?.id.toUpperCase() ?? requestId.toUpperCase()}`}
        accessibilityLabel={`Step ${stepInfo.current} of ${stepInfo.total}: ${currentStatus}`}
      />

      <View style={styles.section}>
        <Text testID={TEST_IDS.myStatusLabel} variant="headlineLg">
          {currentStatus.replace(/_/g, " ")}
        </Text>
        <Text variant="bodyMd" align="left">
          {STATUS_EXPLANATION_COPY[currentStatus]}
        </Text>

        {currentStatus === "CANCELLED" ? (
          <NoticeBanner
            variant="info"
            message="REQUEST CANCELLED BY COORDINATOR · NO SHELTER BEDS ARE HELD"
          />
        ) : null}

        <StatusTimeline
          testID={TEST_IDS.myStatusTimeline}
          currentStatus={currentStatus}
          selfTravel={selfTravel}
          timestamps={req ? { [req.status]: req.createdAt } : {}}
        />

        {req ? (
          <DataGrid
            items={[
              { label: "GROUP SIZE", value: String(req.groupSize), mono: true },
              {
                label: "MODE",
                value: req.approvedMode ?? (req.source === "COMMUNITY" ? "COMMUNITY" : "PENDING"),
              },
              {
                label: "REQUIREMENTS",
                value:
                  req.requirements.length > 0
                    ? req.requirements.map((r) => r.toUpperCase()).join(" · ")
                    : "GENERAL",
              },
              { label: "VERSION", value: `V${req.version}`, mono: true },
            ]}
          />
        ) : null}

        <View style={styles.footerRow}>
          <FreshnessCaption
            updatedAt={query.dataUpdatedAt || req?.createdAt}
            isStale={isStale}
            prefix="LAST SYNCED"
          />
          <ButtonSecondary
            testID={TEST_IDS.myStatusRefreshBtn}
            label="REFRESH"
            icon="refresh"
            fullWidth={false}
            loading={query.isRefetching}
            onPress={() => void query.refetch()}
          />
        </View>
      </View>
    </ScrollView>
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
  section: {
    padding: space.md,
    gap: space.md,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderColor: color.border,
  },
  skeletonHero: {
    margin: space.md,
    height: 140,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
  skeletonTimeline: {
    marginHorizontal: space.md,
    height: 280,
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.border,
  },
});
