import { QueryClient } from "@tanstack/react-query";
import { mapErrorToAppError } from "@/api/errorMap";

export const queryKeys = {
  shelters: {
    all: ["shelters"] as const,
    list: (filters?: Record<string, unknown>) => ["shelters", "list", filters ?? {}] as const,
  },
  requests: {
    detail: (id: string) => ["requests", "detail", id] as const,
    pickup: (id: string) => ["requests", "pickup", id] as const,
  },
  state: {
    snapshot: (workspaceId: string) => ["state", "snapshot", workspaceId] as const,
  },
  assignments: {
    mine: () => ["assignments", "mine"] as const,
  },
  plans: {
    detail: (id: string) => ["plans", "detail", id] as const,
  },
  jobs: {
    detail: (id: string) => ["jobs", "detail", id] as const,
  },
  sim: {
    run: (id: string) => ["sim", "run", id] as const,
    runs: () => ["sim", "runs"] as const,
  },
} as const;

/**
 * Privacy allowlist (C2 / J7): only public shelter queries may be persisted offline.
 * Never persist requests, coordinator state, or responder assignments.
 */
export function shouldDehydratePublicQuery(queryKey: readonly unknown[]): boolean {
  return queryKey[0] === "shelters";
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        gcTime: 5 * 60 * 1000,
        retry: (failureCount, error) => {
          if (failureCount >= 2) return false;
          const mapped = mapErrorToAppError(error);
          return mapped.retryable;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 8000),
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const appQueryClient = createAppQueryClient();
