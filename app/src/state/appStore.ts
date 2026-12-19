import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type PlanId = "free" | "supporter" | "organization";
export type BillingPeriod = "monthly" | "yearly";
export type SubscriptionStatus =
  | "none"
  | "trial"
  | "active"
  | "canceled"
  | "expired"
  | "payment_failed";

export interface SubscriptionState {
  planId: PlanId;
  status: SubscriptionStatus;
  billing: BillingPeriod;
  startedAt?: string;
  renewsAt?: string;
  endsAt?: string;
}

export interface AlertAreaSubscription {
  id: string;
  name: string;
  radiusKm: number;
  severity: "info" | "warning" | "critical";
}

export interface ConsentRecord {
  id: string;
  requestId: string;
  timestamp: string;
}

export interface NotifPrefs {
  requestUpdates: boolean;
  assignmentUpdates: boolean;
  coldWave: boolean;
  closures: boolean;
  quietHours: { on: boolean; from: string; to: string };
}

export interface DisplayPrefs {
  language: "en" | "hi";
  largerText: boolean;
  reduceMotion: boolean;
  dataSaver: boolean;
  notif: NotifPrefs;
}

export interface LocalProfile {
  displayName?: string;
  phone?: string;
  washId?: string;
  needs: string[];
  emergencyContact?: { name: string; phone: string };
}

export interface AppState {
  hydrated: boolean;
  hasSeenIntro: boolean;
  guestMode: boolean;
  onboarding: { complete: boolean; step: string; skipped: string[] };
  prefs: DisplayPrefs;
  profile: LocalProfile;
  savedShelterIds: string[];
  requestHistoryIds: string[];
  consentHistory: ConsentRecord[];
  alertAreas: AlertAreaSubscription[];
  readAlertIds: string[];
  subscription: SubscriptionState;

  setHydrated: (value: boolean) => void;
  setHasSeenIntro: (value: boolean) => void;
  setGuestMode: (value: boolean) => void;
  setOnboardingStep: (step: string) => void;
  skipOnboardingStep: (step: string) => void;
  completeOnboarding: () => void;
  updatePrefs: (patch: Partial<DisplayPrefs>) => void;
  updateNotifPrefs: (patch: Partial<NotifPrefs>) => void;
  updateProfile: (patch: Partial<LocalProfile>) => void;
  toggleSavedShelter: (shelterId: string) => void;
  addRequestHistoryId: (requestId: string) => void;
  addConsentRecord: (requestId: string) => void;
  addAlertArea: (area: AlertAreaSubscription) => void;
  removeAlertArea: (id: string) => void;
  markAlertRead: (id: string) => void;
  setSubscription: (sub: SubscriptionState) => void;
  reset: (scope: "session" | "all") => void;
}

export const INITIAL_PREFS: DisplayPrefs = {
  language: "en",
  largerText: false,
  reduceMotion: false,
  dataSaver: false,
  notif: {
    requestUpdates: true,
    assignmentUpdates: true,
    coldWave: true,
    closures: true,
    quietHours: { on: false, from: "22:00", to: "07:00" },
  },
};

export const INITIAL_SUBSCRIPTION: SubscriptionState = {
  planId: "free",
  status: "none",
  billing: "monthly",
};

const DEFAULT_STATE = {
  hasSeenIntro: false,
  guestMode: false,
  onboarding: { complete: false, step: "language", skipped: [] as string[] },
  prefs: INITIAL_PREFS,
  profile: { needs: [] as string[] } as LocalProfile,
  savedShelterIds: [] as string[],
  requestHistoryIds: [] as string[],
  consentHistory: [] as ConsentRecord[],
  alertAreas: [
    {
      id: "area-central",
      name: "Central Delhi",
      radiusKm: 3,
      severity: "warning" as const,
    },
  ] as AlertAreaSubscription[],
  readAlertIds: [] as string[],
  subscription: INITIAL_SUBSCRIPTION,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hydrated: false,
      ...DEFAULT_STATE,

      setHydrated: (hydrated) => set({ hydrated }),
      setHasSeenIntro: (hasSeenIntro) => set({ hasSeenIntro }),
      setGuestMode: (guestMode) => set({ guestMode }),
      setOnboardingStep: (step) => set((s) => ({ onboarding: { ...s.onboarding, step } })),
      skipOnboardingStep: (step) =>
        set((s) => ({
          onboarding: {
            ...s.onboarding,
            skipped: s.onboarding.skipped.includes(step)
              ? s.onboarding.skipped
              : [...s.onboarding.skipped, step],
          },
        })),
      completeOnboarding: () =>
        set((s) => ({ onboarding: { ...s.onboarding, complete: true, step: "done" } })),
      updatePrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
      updateNotifPrefs: (patch) =>
        set((s) => ({ prefs: { ...s.prefs, notif: { ...s.prefs.notif, ...patch } } })),
      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      toggleSavedShelter: (shelterId) =>
        set((s) => ({
          savedShelterIds: s.savedShelterIds.includes(shelterId)
            ? s.savedShelterIds.filter((id) => id !== shelterId)
            : [...s.savedShelterIds, shelterId],
        })),
      addRequestHistoryId: (requestId) =>
        set((s) => ({
          requestHistoryIds: s.requestHistoryIds.includes(requestId)
            ? s.requestHistoryIds
            : [requestId, ...s.requestHistoryIds].slice(0, 50),
        })),
      addConsentRecord: (requestId) =>
        set((s) => ({
          consentHistory: [
            {
              id: `c-${Date.now()}`,
              requestId,
              timestamp: new Date().toISOString(),
            },
            ...s.consentHistory,
          ].slice(0, 50),
        })),
      addAlertArea: (area) =>
        set((s) => ({
          alertAreas: [...s.alertAreas, area],
        })),
      removeAlertArea: (id) =>
        set((s) => ({
          alertAreas: s.alertAreas.filter((a) => a.id !== id),
        })),
      markAlertRead: (id) =>
        set((s) => ({
          readAlertIds: s.readAlertIds.includes(id) ? s.readAlertIds : [...s.readAlertIds, id],
        })),
      setSubscription: (subscription) => set({ subscription }),
      reset: (scope) =>
        set((s) => {
          if (scope === "session") {
            return {
              guestMode: false,
            };
          }
          return {
            ...DEFAULT_STATE,
            prefs: {
              ...INITIAL_PREFS,
              language: s.prefs.language,
            },
          };
        }),
    }),
    {
      name: "winterlink.app.v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasSeenIntro: state.hasSeenIntro,
        guestMode: state.guestMode,
        onboarding: state.onboarding,
        prefs: state.prefs,
        profile: state.profile,
        savedShelterIds: state.savedShelterIds,
        requestHistoryIds: state.requestHistoryIds,
        consentHistory: state.consentHistory,
        alertAreas: state.alertAreas,
        readAlertIds: state.readAlertIds,
        subscription: state.subscription,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
