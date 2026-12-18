import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { registerAccessTokenProvider } from "../../src/api/authTransport";
import { appTransport } from "../../src/api/transport";
import { useDevScenarioStore } from "../../src/state/stores";

afterEach(() => {
  vi.restoreAllMocks();
  useDevScenarioStore.getState().setUseMocks(true);
});

describe("live authenticated transport", () => {
  it("resolves the current session for coordinator and responder reads", async () => {
    useDevScenarioStore.getState().setUseMocks(false);
    const unregister = registerAccessTokenProvider(async () => "session-token");
    const state = vi.spyOn(apiClient, "getCoordinatorState").mockResolvedValue({} as never);
    const assignments = vi.spyOn(apiClient, "getMyAssignments").mockResolvedValue([]);
    const pickup = vi.spyOn(apiClient, "getRequestPickup").mockResolvedValue({} as never);
    try {
      await appTransport.getCoordinatorState(null);
      await appTransport.getMyAssignments(null);
      await appTransport.getRequestPickup("synthetic-request");
      expect(state).toHaveBeenCalledWith("session-token");
      expect(assignments).toHaveBeenCalledWith("session-token");
      expect(pickup).toHaveBeenCalledWith("synthetic-request", "session-token");
    } finally {
      unregister();
    }
  });

  it("clears the provider when its session unmounts", async () => {
    useDevScenarioStore.getState().setUseMocks(false);
    const unregister = registerAccessTokenProvider(async () => "old-session-token");
    unregister();
    const request = vi.spyOn(apiClient, "getRequest").mockResolvedValue({} as never);
    await appTransport.getRequest("synthetic-request", null);
    expect(request).toHaveBeenCalledWith("synthetic-request", "");
  });
});
