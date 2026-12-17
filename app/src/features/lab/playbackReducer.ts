import type { SimulationEvent, SimulationRun } from "@/mocks/fixtures/data";

export type PlaybackSpeed = 1 | 2 | 4;

export interface PlaybackState {
  run: SimulationRun | null;
  cursor: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  lineage: string[];
}

export type PlaybackAction =
  | { type: "LOAD_RUN"; run: SimulationRun }
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "STEP" }
  | { type: "SEEK"; cursor: number }
  | { type: "RESET" }
  | { type: "SET_SPEED"; speed: PlaybackSpeed };

export const INITIAL_PLAYBACK_STATE: PlaybackState = {
  run: null,
  cursor: 0,
  isPlaying: false,
  speed: 1,
  lineage: [],
};

export function sortEventsDeterministically(events: readonly SimulationEvent[]): SimulationEvent[] {
  return [...events].sort((a, b) => (a.t !== b.t ? a.t - b.t : a.seq - b.seq));
}

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case "LOAD_RUN": {
      const sortedEvents = sortEventsDeterministically(action.run.events);
      const sortedSnapshots = [...action.run.snapshots].sort((a, b) => a.t - b.t);
      const normalizedRun: SimulationRun = {
        ...action.run,
        events: sortedEvents,
        snapshots: sortedSnapshots,
      };
      const label = action.run.parentRunId
        ? `BRANCH ${action.run.id.toUpperCase()} ← ${action.run.parentRunId.toUpperCase()}@T+${String(
            action.run.branchFromT ?? 0,
          ).padStart(2, "0")}`
        : `RUN ${action.run.id.toUpperCase()}`;
      return {
        ...state,
        run: normalizedRun,
        cursor: 0,
        isPlaying: false,
        lineage: [...state.lineage, label],
      };
    }
    case "PLAY": {
      if (!state.run || state.run.snapshots.length === 0) return state;
      const atEnd = state.cursor >= state.run.snapshots.length - 1;
      return {
        ...state,
        cursor: atEnd ? 0 : state.cursor,
        isPlaying: true,
      };
    }
    case "PAUSE":
      return { ...state, isPlaying: false };
    case "STEP": {
      if (!state.run || state.run.snapshots.length === 0) return state;
      const maxIdx = state.run.snapshots.length - 1;
      const next = Math.min(maxIdx, state.cursor + 1);
      return {
        ...state,
        cursor: next,
        isPlaying: next >= maxIdx ? false : state.isPlaying,
      };
    }
    case "SEEK": {
      if (!state.run || state.run.snapshots.length === 0) return state;
      const maxIdx = state.run.snapshots.length - 1;
      return {
        ...state,
        cursor: Math.max(0, Math.min(maxIdx, action.cursor)),
      };
    }
    case "RESET":
      return { ...state, cursor: 0, isPlaying: false };
    case "SET_SPEED":
      return { ...state, speed: action.speed };
    default:
      return state;
  }
}
