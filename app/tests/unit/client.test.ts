import { describe, expect, it, vi } from "vitest";
import { ApiClientError, createApiClient, DEFAULT_API_URL } from "../../src/api/client";
import type { CreateRequestInput } from "../../src/api/client";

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

  it("submits a community request with authentication and its operation key", async () => {
    const body: CreateRequestInput = {
      source: "COMMUNITY",
      groupSize: 2,
      requirements: ["family"],
      coarseCoordinates: { lat: 28.64, lng: 77.21 },
    };
    const response = {
      id: "request-1",
      source: "COMMUNITY",
      groupSize: 2,
      requirements: ["family"],
      status: "PENDING_VERIFICATION",
      createdAt: "2026-12-17T15:00:00Z",
      version: 1,
    };
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(Response.json(response));
    const client = createApiClient("http://127.0.0.1:8000", mockFetch);

    await expect(
      client.createRequest(body, { accessToken: "test-token", idempotencyKey: "operation-1" }),
    ).resolves.toEqual(response);
    expect(mockFetch).toHaveBeenCalledWith("http://127.0.0.1:8000/requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
        "Idempotency-Key": "operation-1",
      },
      body: JSON.stringify(body),
    });
  });
});
