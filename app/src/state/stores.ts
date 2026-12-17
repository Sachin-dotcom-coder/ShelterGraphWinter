import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Role } from "@/auth/roleRouting";
import type { LatLng } from "@/lib/geo";
import type { MapRegion } from "@/config/environment";
import { environment } from "@/config/environment";
import { newOperationKey } from "@/api/idempotency";

// 1. Cross-screen linked selection store (D6, F2, F4)
export type OperationalLayer = "SHELTERS" | "TEAMS" | "REQUESTS" | "PLAN";

interface MapSelectionState {
  selectedShelterId: string | null;
  selectedRequestId: string | null;
  selectedAssignmentId: string | null;
  layers: OperationalLayer[];
  viewport: MapRegion;
  selectShelter: (id: string | null) => void;
  selectRequest: (id: string | null) => void;
  selectAssignment: (id: string | null) => void;
  setLayers: (layers: OperationalLayer[]) => void;
  setViewport: (region: MapRegion) => void;
  clearSelection: () => void;
}

export const useMapSelectionStore = create<MapSelectionState>((set) => ({
  selectedShelterId: null,
  selectedRequestId: null,
  selectedAssignmentId: null,
  layers: ["SHELTERS", "TEAMS", "REQUESTS", "PLAN"],
  viewport: environment.defaultRegion,
  selectShelter: (id) =>
    set({ selectedShelterId: id, selectedRequestId: null, selectedAssignmentId: null }),
  selectRequest: (id) =>
    set({ selectedRequestId: id, selectedShelterId: null, selectedAssignmentId: null }),
  selectAssignment: (id) => set({ selectedAssignmentId: id }),
  setLayers: (layers) => set({ layers }),
  setViewport: (viewport) => set({ viewport }),
  clearSelection: () =>
    set({ selectedShelterId: null, selectedRequestId: null, selectedAssignmentId: null }),
}));

// 2. Request draft store (E6-E8) — NEVER persisted to disk (privacy rule J7/C7)
export type DraftLocationSource = "GPS" | "MANUAL PIN";

export interface DraftLocation {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  capturedAt: string;
  source: DraftLocationSource;
}

export type RequirementKey = "general" | "family" | "women" | "medical" | "elderly";

interface RequestDraftState {
  source: "SELF" | "COMMUNITY";
  groupSize: number;
  requirements: RequirementKey[];
  selfTravel: boolean;
  location: DraftLocation | null;
  consentAt: string | null;
  idempotencyKey: string | null;
  setSource: (source: "SELF" | "COMMUNITY") => void;
  setGroupSize: (size: number) => void;
  setRequirements: (reqs: RequirementKey[]) => void;
  setSelfTravel: (selfTravel: boolean) => void;
  setLocationAndConsent: (location: DraftLocation, consentAt: string) => void;
  ensureIdempotencyKey: () => string;
  discard: () => void;
}

export const useRequestDraftStore = create<RequestDraftState>((set, get) => ({
  source: "SELF",
  groupSize: 1,
  requirements: [],
  selfTravel: false,
  location: null,
  consentAt: null,
  idempotencyKey: null,
  setSource: (source) =>
    set({
      source,
      selfTravel: source === "COMMUNITY" ? false : get().selfTravel,
      idempotencyKey: newOperationKey(),
    }),
  setGroupSize: (groupSize) =>
    set({
      groupSize: Math.max(1, Math.min(20, Math.round(groupSize))),
      idempotencyKey: newOperationKey(),
    }),
  setRequirements: (requirements) => set({ requirements, idempotencyKey: newOperationKey() }),
  setSelfTravel: (selfTravel) => set({ selfTravel, idempotencyKey: newOperationKey() }),
  setLocationAndConsent: (location, consentAt) =>
    set({ location, consentAt, idempotencyKey: newOperationKey() }),
  ensureIdempotencyKey: () => {
    const existing = get().idempotencyKey;
    if (existing) return existing;
    const created = newOperationKey();
    set({ idempotencyKey: created });
    return created;
  },
  discard: () =>
    set({
      source: "SELF",
      groupSize: 1,
      requirements: [],
      selfTravel: false,
      location: null,
      consentAt: null,
      idempotencyKey: null,
    }),
}));

// 3. Current request ID persistence (E10) — stores requestId only, never coordinates
const CURRENT_REQUEST_KEY = "winterlink.currentRequestId";

interface CurrentRequestState {
  requestId: string | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setRequestId: (id: string | null) => Promise<void>;
}

export const useCurrentRequestStore = create<CurrentRequestState>((set) => ({
  requestId: null,
  hydrated: false,
  hydrate: async () => {
    try {
      const saved = await AsyncStorage.getItem(CURRENT_REQUEST_KEY);
      set({ requestId: saved, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  setRequestId: async (id) => {
    set({ requestId: id });
    try {
      if (id) {
        await AsyncStorage.setItem(CURRENT_REQUEST_KEY, id);
      } else {
        await AsyncStorage.removeItem(CURRENT_REQUEST_KEY);
      }
    } catch {
      // Non-fatal storage fallback
    }
  },
}));

// 4. Dev scenario switcher store (C10)
export type ForcedErrorMode = "none" | "409" | "429" | "503" | "timeout" | "offline";

interface DevScenarioState {
  useMocks: boolean;
  activeRole: Role;
  latencyMs: number;
  forcedError: ForcedErrorMode;
  gpsDenied: boolean;
  scenarioName: string;
  setUseMocks: (useMocks: boolean) => void;
  setActiveRole: (role: Role) => void;
  setLatencyMs: (ms: number) => void;
  setForcedError: (err: ForcedErrorMode) => void;
  consumeNextError: () => ForcedErrorMode;
  setGpsDenied: (denied: boolean) => void;
  applyScenarioPreset: (name: string) => void;
  resetScenario: () => void;
}

export const useDevScenarioStore = create<DevScenarioState>((set, get) => ({
  useMocks: environment.useMocks,
  activeRole: "COMMUNITY",
  latencyMs: 120,
  forcedError: "none",
  gpsDenied: false,
  scenarioName: "default",
  setUseMocks: (useMocks) => set({ useMocks }),
  setActiveRole: (activeRole) => set({ activeRole }),
  setLatencyMs: (latencyMs) => set({ latencyMs: Math.max(0, latencyMs) }),
  setForcedError: (forcedError) => set({ forcedError }),
  consumeNextError: () => {
    const current = get().forcedError;
    if (current !== "none" && current !== "offline") {
      set({ forcedError: "none" });
    }
    return current;
  },
  setGpsDenied: (gpsDenied) => set({ gpsDenied }),
  applyScenarioPreset: (name) => {
    switch (name) {
      case "stale-plan":
        set({
          activeRole: "COORDINATOR",
          forcedError: "409",
          scenarioName: "stale-plan",
        });
        break;
      case "gps-denied":
        set({
          activeRole: "COMMUNITY",
          gpsDenied: true,
          scenarioName: "gps-denied",
        });
        break;
      case "network-timeout":
        set({
          forcedError: "timeout",
          scenarioName: "network-timeout",
        });
        break;
      case "offline":
        set({
          forcedError: "offline",
          scenarioName: "offline",
        });
        break;
      case "rate-limited":
        set({
          forcedError: "429",
          scenarioName: "rate-limited",
        });
        break;
      default:
        set({
          forcedError: "none",
          gpsDenied: false,
          latencyMs: 120,
          scenarioName: "default",
        });
        break;
    }
  },
  resetScenario: () =>
    set({
      latencyMs: 120,
      forcedError: "none",
      gpsDenied: false,
      scenarioName: "default",
    }),
}));

export interface SimulatedPinState {
  pin: LatLng;
}
