import { describe, expect, it, vi } from "vitest";
import { ApiClientError, createApiClient, DEFAULT_API_URL } from "../../src/api/client";

describe("apiClient", () => {
  it("defaults to local mock API URL", () => {
    expect(DEFAULT_API_URL).toBe("http://127.0.0.1:8000");
  });

  it("calls GET /state on configured base URL", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ snapshotVersion: 1, shelters: [], requests: [], teams: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = createApiClient("http://127.0.0.1:8000/", mockFetch);
    const snapshot = await client.getState();

    expect(mockFetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/state",
      expect.objectContaining({
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
      }),
    );
    expect(snapshot.snapshotVersion).toBe(1);
  });

  it("raises ApiClientError on non-2xx structured error", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ code: "NOT_IMPLEMENTED", message: "stub endpoint" }), {
        status: 501,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = createApiClient("http://127.0.0.1:8000", mockFetch);
    await expect(client.createPlan({})).rejects.toBeInstanceOf(ApiClientError);
  });
});
