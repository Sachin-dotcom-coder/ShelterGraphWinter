import { describe, expect, it, vi } from "vitest";
import { createMemoryRefreshStorage, createSession } from "../../src/auth/session";

describe("mobile session", () => {
  it("isolates web refresh tokens in memory and clears them on logout", async () => {
    const first = createMemoryRefreshStorage();
    const next = createMemoryRefreshStorage();
    await first.save("temporary-token");
    expect(await first.read()).toBe("temporary-token");
    expect(await next.read()).toBeNull();
    await first.clear();
    expect(await first.read()).toBeNull();
  });

  it("shares one refresh and clears the refresh token on logout", async () => {
    const storage = {
      read: vi.fn().mockResolvedValue("test-refresh"),
      save: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    };
    const refresh = vi.fn().mockResolvedValue({ access_token: "test-access", expires_in: 3600 });
    const session = createSession(storage, refresh);
    expect(await Promise.all([session.getAccessToken(), session.getAccessToken()])).toEqual([
      "test-access",
      "test-access",
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    await session.logout();
    expect(storage.clear).toHaveBeenCalledOnce();
  });
});
