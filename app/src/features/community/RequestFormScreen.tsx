import { useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { CreateRequestInput } from "@/api/client";
import { describeAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { DataGrid } from "@/components/domain/DataGrid";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Stepper, ToggleStrip } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { prepareRequestLocation } from "@/location/consent";
import { queryKeys } from "@/state/queryClient";
import { useCurrentRequestStore, useRequestDraftStore, type RequirementKey } from "@/state/stores";
import { useApiMutation } from "@/state/useApiMutation";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { formatLocalTime } from "@/lib/format";
import { TEST_IDS } from "@/testing/ids";
import { color, space } from "@/theme/tokens";
import { requestFormSchema } from "./validation";

export function RequestFormScreen(): ReactElement {
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const draft = useRequestDraftStore();
  const setCurrentRequestId = useCurrentRequestStore((s) => s.setRequestId);
  const [step, setStep] = useState<"FORM" | "REVIEW">("FORM");
  const [validationError, setValidationError] = useState<string | null>(null);

  const idempotencyKey = draft.ensureIdempotencyKey();

  const submitMutation = useApiMutation({
    fixedIdempotencyKey: idempotencyKey,
    mutationFn: (payload: CreateRequestInput, ctx) => appTransport.createRequest(payload, ctx),
    invalidateKeys: [queryKeys.shelters.all],
    onSuccess: async (created) => {
      await setCurrentRequestId(created.id);
      draft.discard();
      router.replace("/community/my-status");
    },
  });

  const handleContinue = () => {
    const parsed = requestFormSchema.safeParse({
      source: draft.source,
      groupSize: draft.groupSize,
      requirements: draft.requirements,
      selfTravel: draft.selfTravel,
    });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Check your request details.");
      return;
    }
    if (!draft.location || !draft.consentAt) {
      setValidationError("Confirm your location and sharing consent before continuing.");
      return;
    }
    setValidationError(null);
    setStep("REVIEW");
  };

  const handleSubmit = () => {
    if (!draft.location || !draft.consentAt) {
      setValidationError("Confirm your location before submitting.");
      return;
    }
    const preparedLoc = prepareRequestLocation(
      draft.source,
      {
        coordinates: { lat: draft.location.lat, lng: draft.location.lng },
        capturedAt: draft.location.capturedAt,
        accuracyMeters: draft.location.accuracyMeters,
      },
      draft.consentAt,
    );

    const payload: CreateRequestInput =
      draft.source === "SELF"
        ? {
            source: "SELF",
            groupSize: draft.groupSize,
            requirements: draft.requirements,
            coarseCoordinates: preparedLoc.coarseCoordinates,
            transportPreference: draft.selfTravel ? "SELF_TRAVEL" : "ASSISTED",
            ...(preparedLoc.pickup ? { pickup: preparedLoc.pickup } : {}),
          }
        : {
            source: "COMMUNITY",
            groupSize: draft.groupSize,
            requirements: draft.requirements,
            coarseCoordinates: preparedLoc.coarseCoordinates,
          };

    submitMutation.mutate(payload);
  };

  const errorUi = submitMutation.appError ? describeAppError(submitMutation.appError) : null;

  return (
    <ScreenRedGuardProvider>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        {step === "FORM" ? (
          <View style={styles.section}>
            <Text variant="headlineLg">REQUEST SHELTER ASSISTANCE</Text>

            <ChipStrip
              testID={TEST_IDS.requestSourceStrip}
              value={draft.source}
              onChange={(next) => draft.setSource(next)}
              options={[
                { value: "SELF", label: "FOR ME", icon: "user" },
                { value: "COMMUNITY", label: "FOR SOMEONE ELSE", icon: "eye" },
              ]}
            />

            <Stepper
              testID={TEST_IDS.requestGroupStepper}
              minusTestID={TEST_IDS.requestGroupMinus}
              plusTestID={TEST_IDS.requestGroupPlus}
              label="GROUP SIZE (PEOPLE)"
              value={draft.groupSize}
              min={1}
              max={20}
              onChange={draft.setGroupSize}
            />

            <View style={styles.fieldGroup}>
              <Text variant="labelUppercase">REQUIREMENTS (SELECT ALL THAT APPLY)</Text>
              <ChipStrip<RequirementKey>
                mode="multi"
                scrollable
                value={draft.requirements}
                onChange={draft.setRequirements}
                options={[
                  { value: "family", label: "FAMILY", icon: "users-group-rounded" },
                  { value: "elderly", label: "ACCESSIBILITY", icon: "accessibility" },
                  { value: "medical", label: "MEDICAL", icon: "medical-kit" },
                  { value: "women", label: "WOMEN", icon: "women" },
                  { value: "general", label: "GENERAL", icon: "home-2" },
                ]}
              />
            </View>

            {draft.source === "SELF" ? (
              <ToggleStrip
                testID={TEST_IDS.requestSelfTravelToggle}
                label="I CAN TRAVEL MYSELF"
                value={draft.selfTravel}
                onChange={draft.setSelfTravel}
              />
            ) : null}

            <NoticeBanner
              variant="info"
              message="URGENCY IS SET BY A COORDINATOR AFTER VERIFICATION"
            />

            {!draft.location ? (
              <NoticeBanner
                variant="info"
                message="LOCATION NOT CONFIRMED YET"
                actionLabel="SET LOCATION"
                onAction={() => router.push("/community/location")}
              />
            ) : (
              <NoticeBanner
                variant="info"
                message={`LOCATION READY · ${draft.location.source}${
                  draft.location.accuracyMeters
                    ? ` · ±${Math.round(draft.location.accuracyMeters)} M`
                    : ""
                }`}
                actionLabel="EDIT"
                onAction={() => router.push("/community/location")}
              />
            )}

            {validationError ? <NoticeBanner variant="error" message={validationError} /> : null}

            <ButtonPrimary
              testID={TEST_IDS.requestContinueBtn}
              label="REVIEW REQUEST"
              icon="alt-arrow-right"
              onPress={handleContinue}
            />
            <ButtonText
              testID={TEST_IDS.requestDiscardBtn}
              label="DISCARD DRAFT"
              onPress={() => {
                draft.discard();
                router.replace("/community");
              }}
            />
          </View>
        ) : (
          <View style={styles.section}>
            <Text variant="headlineLg">REVIEW REQUEST</Text>

            <DataGrid
              items={[
                {
                  label: "SOURCE",
                  value: draft.source === "SELF" ? "FOR ME (SELF)" : "COMMUNITY REPORT",
                },
                { label: "GROUP SIZE", value: String(draft.groupSize), mono: true },
                {
                  label: "REQUIREMENTS",
                  value:
                    draft.requirements.length > 0
                      ? draft.requirements.map((r) => r.toUpperCase()).join(" · ")
                      : "GENERAL",
                },
                {
                  label: "TRAVEL MODE",
                  value: draft.selfTravel ? "SELF TRAVEL" : "ASSISTED PICKUP",
                },
                {
                  label: "LOCATION",
                  value: draft.location
                    ? `${draft.location.source}${
                        draft.location.accuracyMeters
                          ? ` · ±${Math.round(draft.location.accuracyMeters)} M`
                          : ""
                      } · ${draft.source === "SELF" ? "SHARED WITH COORDINATORS" : "COARSE ONLY"}`
                    : "UNSET",
                },
                {
                  label: "CONSENT TIME",
                  value: formatLocalTime(draft.consentAt),
                  mono: true,
                },
              ]}
            />

            <NoticeBanner
              variant="info"
              message="SUBMITTING SENDS A REQUEST FOR VERIFICATION · NOTHING IS RESERVED YET"
            />

            {submitMutation.isError && errorUi ? (
              <NoticeBanner
                variant={errorUi.bannerVariant}
                message={`NOT SENT · NOTHING IS RESERVED · ${errorUi.message}`}
                refId={submitMutation.appError?.requestId}
                actionLabel="RETRY"
                onAction={handleSubmit}
              />
            ) : null}

            <ButtonPrimary
              testID={TEST_IDS.reviewSubmitBtn}
              label={isOnline ? "SUBMIT REQUEST" : "OFFLINE · CANNOT SUBMIT"}
              icon={isOnline ? "hand-heart" : "wi-fi-router-minimalistic"}
              disabled={!isOnline}
              loading={submitMutation.isPending}
              onPress={handleSubmit}
            />
            <ButtonSecondary
              label="BACK TO EDIT"
              disabled={submitMutation.isPending}
              onPress={() => setStep("FORM")}
            />
          </View>
        )}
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
    padding: space.md,
    paddingBottom: space.xl,
  },
  section: {
    gap: space.md,
  },
  fieldGroup: {
    gap: space.xs,
  },
});
